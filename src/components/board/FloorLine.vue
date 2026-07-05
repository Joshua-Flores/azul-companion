<script setup lang="ts">
import { FLOOR_PENALTIES, type FloorItem } from '@/engine/types'
import Tile from './Tile.vue'
import { vLongPress } from '@/composables/longPress'

const props = defineProps<{
  floor: FloorItem[]
  /** Show the tappable [1] chip affordance (chip still in the center). */
  chipAvailable?: boolean
  interactive?: boolean
}>()

const emit = defineEmits<{
  tapFloor: []
  longFloor: []
  takeChip: []
}>()

function itemAt(slot: number): FloorItem | null {
  return props.floor[slot] ?? null
}
</script>

<template>
  <div class="flex items-end gap-[calc(var(--gap)*3)]">
    <button
      v-long-press="() => emit('longFloor')"
      type="button"
      class="flex-1 rounded-md active:bg-foreground/5"
      :disabled="!interactive"
      aria-label="Floor line"
      @click="emit('tapFloor')"
    >
      <div class="grid grid-cols-7 gap-[var(--gap)] max-w-[calc(var(--cell)*7_+_var(--gap)*6)]">
        <span
          v-for="(penalty, i) in FLOOR_PENALTIES"
          :key="i"
          class="text-center text-[0.6rem] font-medium tabular-nums text-muted-foreground"
          >−{{ penalty }}</span
        >
        <template v-for="i in 7" :key="i">
          <Tile
            v-if="itemAt(i - 1) === 'first'"
            chip
            class="w-full"
          />
          <Tile
            v-else
            :color="(itemAt(i - 1) as any) ?? null"
            class="w-full"
          />
        </template>
      </div>
      <p v-if="floor.length > 7" class="mt-1 text-left text-xs text-muted-foreground">
        +{{ floor.length - 7 }} more (no extra penalty)
      </p>
    </button>

    <button
      v-if="chipAvailable && interactive"
      type="button"
      class="flex flex-col items-center gap-1 rounded-md p-1 active:bg-foreground/5"
      aria-label="Take the first-player chip"
      @click="emit('takeChip')"
    >
      <Tile chip class="w-(--cell)" />
      <span class="text-[0.6rem] text-muted-foreground">first?</span>
    </button>
  </div>
</template>
