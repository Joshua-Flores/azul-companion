<script setup lang="ts">
import { computed } from 'vue'
import { History, Trophy } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import Wall from '@/components/board/Wall.vue'
import { computeEndBonuses } from '@/engine/scoring'
import type { GameState } from '@/engine/types'

const props = defineProps<{
  state: GameState
}>()

const emit = defineEmits<{
  newGame: []
  showHistory: []
}>()

const results = computed(() =>
  props.state.playerNames
    .map((name, p) => {
      const board = props.state.boards[p]!
      return { name, p, score: board.score, wall: board.wall, bonuses: computeEndBonuses(board.wall) }
    })
    .sort((a, b) => b.score - a.score),
)

const topScore = computed(() => results.value[0]?.score ?? 0)
</script>

<template>
  <div class="flex min-h-svh flex-col gap-6 px-4 pb-[max(env(safe-area-inset-bottom),1.5rem)] pt-[max(env(safe-area-inset-top),1.5rem)]">
    <header class="text-center">
      <h1 class="font-display text-3xl font-semibold">Game over</h1>
      <p class="mt-1 text-sm text-muted-foreground">Final scores, bonuses included</p>
    </header>

    <!-- side-by-side boards -->
    <div class="grid flex-1 content-start gap-3" :class="results.length > 1 ? 'grid-cols-2' : 'grid-cols-1'">
      <section
        v-for="r in results"
        :key="r.p"
        class="flex flex-col items-center gap-2 rounded-2xl border bg-card p-3"
        :class="r.score === topScore ? 'border-foreground/50 shadow-md' : ''"
      >
        <p class="flex items-center gap-1.5 text-sm font-medium">
          <Trophy v-if="r.score === topScore" class="size-4" />
          {{ r.name }}
        </p>
        <p class="font-display text-5xl font-semibold tabular-nums">{{ r.score }}</p>

        <div style="--cell: clamp(1.1rem, 5.5vw, 1.75rem); --gap: 0.15rem">
          <Wall :wall="r.wall" />
        </div>

        <!-- itemized end bonuses -->
        <dl class="mt-1 w-full space-y-0.5 text-xs tabular-nums text-muted-foreground">
          <div class="flex justify-between">
            <dt>rows ×{{ r.bonuses.rows.length }}</dt>
            <dd>+{{ r.bonuses.rowPoints }}</dd>
          </div>
          <div class="flex justify-between">
            <dt>columns ×{{ r.bonuses.cols.length }}</dt>
            <dd>+{{ r.bonuses.colPoints }}</dd>
          </div>
          <div class="flex justify-between">
            <dt>color sets ×{{ r.bonuses.colors.length }}</dt>
            <dd>+{{ r.bonuses.colorPoints }}</dd>
          </div>
          <div class="flex justify-between border-t border-border/60 pt-0.5 font-medium text-foreground">
            <dt>bonus total</dt>
            <dd>+{{ r.bonuses.total }}</dd>
          </div>
        </dl>
      </section>
    </div>

    <div class="flex flex-col gap-2">
      <Button size="lg" class="h-14 text-base" @click="emit('newGame')">New game</Button>
      <Button variant="ghost" class="text-muted-foreground" @click="emit('showHistory')">
        <History /> View history
      </Button>
    </div>
  </div>
</template>
