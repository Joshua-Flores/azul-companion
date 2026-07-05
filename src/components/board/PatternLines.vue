<script setup lang="ts">
import type { BoardState, TileColor } from '@/engine/types'
import { lineCapacity } from '@/engine/types'
import { canPlaceOnLine } from '@/engine/legality'
import Tile from './Tile.vue'
import { vLongPress } from '@/composables/longPress'

const props = defineProps<{
  board: BoardState
  /** While a color is being logged, lines that can't take it gray out. */
  activeColor?: TileColor | null
  interactive?: boolean
}>()

const emit = defineEmits<{
  tapLine: [line: number]
  longLine: [line: number]
}>()

function grayed(line: number): boolean {
  return !!props.activeColor && !canPlaceOnLine(props.board, line, props.activeColor)
}

/** Slot `s` (left→right) is filled when it falls in the right-aligned run of `count`. */
function filled(line: number, slot: number): boolean {
  return slot >= lineCapacity(line) - props.board.patternLines[line]!.count
}
</script>

<template>
  <div class="flex flex-col gap-[var(--gap)]">
    <button
      v-for="(pl, line) in board.patternLines"
      :key="line"
      v-long-press="() => emit('longLine', line)"
      type="button"
      class="flex w-full items-center justify-end gap-[var(--gap)] rounded-md py-px transition-opacity active:bg-foreground/5"
      :class="grayed(line) ? 'opacity-30' : ''"
      :disabled="!interactive"
      :aria-label="`Pattern line ${line + 1}`"
      @click="emit('tapLine', line)"
    >
      <Tile
        v-for="slot in lineCapacity(line)"
        :key="slot"
        :color="filled(line, slot - 1) ? pl.color : null"
        class="w-(--cell) shrink-0"
      />
    </button>
  </div>
</template>
