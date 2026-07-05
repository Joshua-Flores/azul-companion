<script setup lang="ts">
import type { BoardState, TileColor } from '@/engine/types'
import PatternLines from './PatternLines.vue'
import Wall from './Wall.vue'
import FloorLine from './FloorLine.vue'
import ScoreNumeral from './ScoreNumeral.vue'

defineProps<{
  board: BoardState
  name: string
  round: number
  /** [1] chip still in the center → show the take affordance. */
  chipAvailable?: boolean
  /** Color mid-log: gray out illegal pattern lines. */
  activeColor?: TileColor | null
  interactive?: boolean
}>()

const emit = defineEmits<{
  tapLine: [line: number]
  tapFloor: []
  takeChip: []
  longLine: [line: number]
  longWall: [row: number, col: number]
  longFloor: []
  longScore: []
}>()
</script>

<template>
  <section
    class="flex h-full flex-col gap-4 rounded-2xl border bg-card px-3 pb-4 pt-2 shadow-sm"
    style="--cell: clamp(1.5rem, 7vw, 2.6rem); --gap: clamp(0.2rem, 1vw, 0.3rem)"
  >
    <header class="relative">
      <p class="absolute left-0 top-1 text-xs font-medium text-muted-foreground">
        {{ name }}
      </p>
      <p class="absolute right-0 top-1 text-xs tabular-nums text-muted-foreground">R{{ round }}</p>
      <ScoreNumeral
        :score="board.score"
        :interactive="interactive"
        @long-score="emit('longScore')"
      />
    </header>

    <div class="flex items-start justify-center gap-[calc(var(--gap)*4)]">
      <PatternLines
        class="flex-1"
        :board="board"
        :active-color="activeColor"
        :interactive="interactive"
        @tap-line="(line) => emit('tapLine', line)"
        @long-line="(line) => emit('longLine', line)"
      />
      <Wall
        :wall="board.wall"
        :interactive="interactive"
        @long-cell="(r, c) => emit('longWall', r, c)"
      />
    </div>

    <FloorLine
      class="mt-auto"
      :floor="board.floor"
      :chip-available="chipAvailable"
      :interactive="interactive"
      @tap-floor="emit('tapFloor')"
      @long-floor="emit('longFloor')"
      @take-chip="emit('takeChip')"
    />
  </section>
</template>
