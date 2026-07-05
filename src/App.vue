<script setup lang="ts">
import { computed, ref } from 'vue'
import NewGameScreen from '@/components/setup/NewGameScreen.vue'
import GameScreen from '@/components/GameScreen.vue'
import FinalScreen from '@/components/scoring/FinalScreen.vue'
import HistorySheet from '@/components/history/HistorySheet.vue'
import { useGame } from '@/stores/useGame'
import { useTheme } from '@/composables/useTheme'
import { useWakeLock } from '@/composables/useWakeLock'

const game = useGame()
const { dark, toggle } = useTheme()

/** Ask before dropping back into a saved game — the resume banner handles it. */
const setupOverride = ref(game.state.value !== null && !game.state.value.finished)

const screen = computed<'setup' | 'game' | 'final'>(() => {
  if (!game.state.value || setupOverride.value) return 'setup'
  return game.state.value.finished ? 'final' : 'game'
})

const resumable = computed(() =>
  game.state.value && !game.state.value.finished
    ? { round: game.state.value.round, players: game.state.value.playerNames }
    : null,
)

const finalHistoryOpen = ref(false)

// Keep the screen awake during an active game (table mode).
useWakeLock(computed(() => screen.value === 'game'))

function start(players: string[]) {
  game.newGame(players)
  setupOverride.value = false
}

function discard() {
  game.abandonGame()
  setupOverride.value = false
}
</script>

<template>
  <NewGameScreen
    v-if="screen === 'setup'"
    :resumable="resumable"
    :dark="dark"
    @start="start"
    @resume="setupOverride = false"
    @discard="discard"
    @toggle-dark="toggle"
  />

  <GameScreen v-else-if="screen === 'game'" />

  <template v-else>
    <FinalScreen
      :state="game.state.value!"
      @new-game="game.abandonGame()"
      @show-history="finalHistoryOpen = true"
    />
    <HistorySheet
      v-model:open="finalHistoryOpen"
      :history="game.history.value"
      @undo="(i) => game.undo(i)"
      @abandon="game.abandonGame()"
    />
  </template>
</template>
