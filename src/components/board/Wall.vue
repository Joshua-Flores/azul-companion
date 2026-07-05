<script setup lang="ts">
import { wallColorAt } from '@/engine/wall'
import Tile from './Tile.vue'
import { vLongPress } from '@/composables/longPress'

const props = defineProps<{
  wall: boolean[][]
  interactive?: boolean
  /** Cells to emphasize (scoring run highlight), as "r,c" keys. */
  highlight?: Set<string>
  /** Cell to pulse (the tile just placed), as "r,c". */
  pulse?: string | null
}>()

const emit = defineEmits<{
  longCell: [row: number, col: number]
}>()

function cellState(r: number, c: number) {
  const key = `${r},${c}`
  return {
    filled: props.wall[r]![c]!,
    highlighted: props.highlight?.has(key) ?? false,
    pulsing: props.pulse === key,
  }
}
</script>

<template>
  <div class="grid grid-cols-5 gap-[var(--gap)] rounded-md bg-secondary p-[var(--gap)]">
    <template v-for="r in 5" :key="r">
      <component
        :is="interactive ? 'button' : 'div'"
        v-for="c in 5"
        :key="c"
        v-long-press="() => interactive && emit('longCell', r - 1, c - 1)"
        :type="interactive ? 'button' : undefined"
        class="relative w-(--cell)"
        :aria-label="`Wall row ${r} column ${c}`"
      >
        <Tile
          :color="wallColorAt(r - 1, c - 1)"
          :ghost="!cellState(r - 1, c - 1).filled"
          class="w-full"
          :class="cellState(r - 1, c - 1).pulsing ? 'tile-pulse' : ''"
        />
        <span
          v-if="cellState(r - 1, c - 1).highlighted"
          class="pointer-events-none absolute -inset-0.5 rounded-none ring-2 ring-foreground/80"
        />
      </component>
    </template>
  </div>
</template>

<style scoped>
.tile-pulse {
  animation: tile-pulse 0.9s ease-in-out infinite;
}
@keyframes tile-pulse {
  0%,
  100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.14);
  }
}
@media (prefers-reduced-motion: reduce) {
  .tile-pulse {
    animation: none;
    outline: 3px solid currentColor;
    outline-offset: 2px;
    border-radius: 0;
  }
}
</style>
