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
    class="flex h-full flex-col gap-4 rounded-2xl border bg-card px-3 pb-4 pt-2 shadow-sm [--cell:clamp(2rem,min(12.5vw,5.5svh),2.9rem)] md:[--cell:clamp(2.5rem,min(6vw,7svh),3.5rem)] xl:[--cell:clamp(1.75rem,min(3.6vw,7svh),3.25rem)]"
    style="--gap: clamp(0.2rem, 1vw, 0.3rem)"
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

    <!-- Mobile stacks vertically (wall on top, tiling rows below) to save width;
         wider screens sit them side by side like the physical board. -->
    <div
      class="flex flex-col-reverse items-center gap-[calc(var(--gap)*4)] xl:flex-row xl:items-start xl:justify-center"
    >
      <PatternLines
        class="xl:flex-1"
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
