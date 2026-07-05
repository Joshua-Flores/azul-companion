<script setup lang="ts">
import { computed, ref } from 'vue'
import { History } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import PlayerBoard from '@/components/board/PlayerBoard.vue'
import DraftSheet from '@/components/logging/DraftSheet.vue'
import ScoreRoundOverlay from '@/components/scoring/ScoreRoundOverlay.vue'
import HistorySheet from '@/components/history/HistorySheet.vue'
import CorrectionSheet, { type CorrectionTarget } from '@/components/edit/CorrectionSheet.vue'
import { useGame } from '@/stores/useGame'
import type { TileColor } from '@/engine/types'

const game = useGame()
const state = computed(() => game.state.value!)

// --- draft logging ---
const draftTarget = ref<{ player: number; target: number | 'floor' } | null>(null)
const draftOpen = computed({
  get: () => draftTarget.value !== null,
  set: (v) => {
    if (!v) draftTarget.value = null
  },
})
/** Color mid-selection — grays illegal lines on the board behind the sheet. */
const activeColor = ref<TileColor | null>(null)

function openDraft(player: number, target: number | 'floor') {
  draftTarget.value = { player, target }
}

function logDraft(color: TileColor, count: number) {
  const t = draftTarget.value
  if (t) game.logDraft(t.player, color, count, t.target)
}

// --- corrections ---
const correctionTarget = ref<CorrectionTarget | null>(null)
const correctionOpen = computed({
  get: () => correctionTarget.value !== null,
  set: (v) => {
    if (!v) correctionTarget.value = null
  },
})

// --- sheets & overlay ---
const historyOpen = ref(false)
const scoring = ref(false)

function commitScore() {
  game.scoreRound()
  scoring.value = false
}

const playing = computed(() => !state.value.finished)
</script>

<template>
  <div class="flex h-svh flex-col">
    <!-- quiet chrome: round left, history right -->
    <header
      class="flex items-center justify-between px-4 pt-[max(env(safe-area-inset-top),0.5rem)]"
    >
      <p class="text-sm font-medium tabular-nums text-muted-foreground">
        Round {{ state.round }}
      </p>
      <Button
        variant="ghost"
        size="icon"
        class="text-muted-foreground"
        aria-label="History"
        @click="historyOpen = true"
      >
        <History />
      </Button>
    </header>

    <!-- board pager: edge-peek horizontal swipe -->
    <div
      class="flex flex-1 snap-x snap-mandatory gap-3 overflow-x-auto overflow-y-hidden px-[6vw] py-2 md:gap-6 md:px-8"
      :class="
        state.boards.length === 1
          ? 'justify-center'
          : state.boards.length === 2
            ? 'md:justify-center'
            : ''
      "
    >
      <div
        v-for="(board, p) in state.boards"
        :key="p"
        class="h-full shrink-0 snap-center"
        :class="
          state.boards.length === 1
            ? 'w-full md:max-w-3xl'
            : 'w-[88vw] max-w-md md:w-[47vw] md:max-w-3xl'
        "
      >
        <PlayerBoard
          :board="board"
          :name="state.playerNames[p]!"
          :round="state.round"
          :chip-available="state.firstPlayer === null"
          :active-color="draftTarget?.player === p ? activeColor : null"
          :interactive="playing"
          @tap-line="(line) => openDraft(p, line)"
          @tap-floor="openDraft(p, 'floor')"
          @take-chip="game.takeFirstPlayer(p)"
          @long-line="(line) => (correctionTarget = { player: p, kind: 'line', line })"
          @long-wall="(row, col) => (correctionTarget = { player: p, kind: 'wall', row, col })"
          @long-floor="correctionTarget = { player: p, kind: 'floor' }"
          @long-score="correctionTarget = { player: p, kind: 'score' }"
        />
      </div>
    </div>

    <!-- the one demand for attention -->
    <footer class="px-4 pb-[max(env(safe-area-inset-bottom),1rem)] pt-1">
      <Button
        size="lg"
        class="h-14 w-full text-base"
        :disabled="!playing"
        @click="scoring = true"
      >
        Score round
      </Button>
    </footer>

    <DraftSheet
      v-model:open="draftOpen"
      :board="draftTarget ? state.boards[draftTarget.player]! : null"
      :player-name="draftTarget ? state.playerNames[draftTarget.player]! : ''"
      :target="draftTarget?.target ?? null"
      @color-change="(c) => (activeColor = c)"
      @log="logDraft"
    />

    <CorrectionSheet
      v-model:open="correctionOpen"
      :target="correctionTarget"
      :board="correctionTarget ? state.boards[correctionTarget.player]! : null"
      :player-name="correctionTarget ? state.playerNames[correctionTarget.player]! : ''"
      @apply="(player, patch) => game.correct(player, patch)"
    />

    <HistorySheet
      v-model:open="historyOpen"
      :history="game.history.value"
      @undo="(i) => game.undo(i)"
      @abandon="game.abandonGame()"
    />

    <ScoreRoundOverlay
      v-if="scoring"
      :state="state"
      @commit="commitScore"
      @close="scoring = false"
    />
  </div>
</template>
