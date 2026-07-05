<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Minus, Plus, X } from 'lucide-vue-next'
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer'
import { Button } from '@/components/ui/button'
import Tile from '@/components/board/Tile.vue'
import type { CorrectionPatch } from '@/engine/events'
import {
  lineCapacity,
  TILE_COLORS,
  type BoardState,
  type FloorItem,
  type TileColor,
} from '@/engine/types'
import { wallColorAt } from '@/engine/wall'

export interface CorrectionTarget {
  player: number
  kind: 'wall' | 'line' | 'floor' | 'score'
  row?: number
  col?: number
  line?: number
}

const props = defineProps<{
  open: boolean
  target: CorrectionTarget | null
  board: BoardState | null
  playerName: string
}>()

const emit = defineEmits<{
  'update:open': [open: boolean]
  apply: [player: number, patch: CorrectionPatch]
}>()

// Local editable copies, initialized from the board each time the sheet opens.
const lineColor = ref<TileColor | null>(null)
const lineCount = ref(0)
const floorItems = ref<FloorItem[]>([])
const score = ref(0)

watch(
  () => props.open,
  (open) => {
    if (!open || !props.target || !props.board) return
    const t = props.target
    if (t.kind === 'line' && t.line !== undefined) {
      const pl = props.board.patternLines[t.line]!
      lineColor.value = pl.color
      lineCount.value = pl.count
    } else if (t.kind === 'floor') {
      floorItems.value = [...props.board.floor]
    } else if (t.kind === 'score') {
      score.value = props.board.score
    }
  },
)

const title = computed(() => {
  const t = props.target
  if (!t) return ''
  switch (t.kind) {
    case 'wall':
      return `Wall · row ${t.row! + 1}, ${wallColorAt(t.row!, t.col!)}`
    case 'line':
      return `Pattern line ${t.line! + 1}`
    case 'floor':
      return 'Floor line'
    case 'score':
      return 'Score'
  }
})

const wallFilled = computed(() => {
  const t = props.target
  if (!t || t.kind !== 'wall' || !props.board) return false
  return props.board.wall[t.row!]![t.col!]!
})

const capacity = computed(() =>
  props.target?.kind === 'line' && props.target.line !== undefined
    ? lineCapacity(props.target.line)
    : 0,
)

function apply(patch: CorrectionPatch) {
  if (!props.target) return
  emit('apply', props.target.player, patch)
  emit('update:open', false)
}

function applyLine() {
  const t = props.target!
  apply({
    patternLines: [
      {
        line: t.line!,
        color: lineCount.value === 0 ? null : lineColor.value,
        count: lineColor.value === null ? 0 : lineCount.value,
      },
    ],
  })
}

function pickLineColor(c: TileColor) {
  lineColor.value = c
  if (lineCount.value === 0) lineCount.value = 1
}
</script>

<template>
  <Drawer :open="open" @update:open="(v: boolean) => emit('update:open', v)">
    <DrawerContent class="pb-[max(env(safe-area-inset-bottom),1rem)]">
      <DrawerHeader class="pb-2">
        <DrawerTitle class="font-display">Set true state · {{ title }}</DrawerTitle>
        <DrawerDescription>
          {{ playerName }} · recorded as a manual correction so history stays honest
        </DrawerDescription>
      </DrawerHeader>

      <div v-if="target" class="flex flex-col gap-5 px-4">
        <!-- wall cell: filled / empty -->
        <template v-if="target.kind === 'wall'">
          <div class="flex justify-center" style="--cell: 3.5rem">
            <Tile :color="wallColorAt(target.row!, target.col!)" :ghost="!wallFilled" class="w-(--cell)" />
          </div>
          <div class="grid grid-cols-2 gap-3">
            <Button
              size="lg"
              class="h-14"
              :variant="wallFilled ? 'outline' : 'default'"
              @click="apply({ wall: [{ row: target.row!, col: target.col!, filled: true }] })"
            >
              Tile placed
            </Button>
            <Button
              size="lg"
              class="h-14"
              :variant="wallFilled ? 'default' : 'outline'"
              @click="apply({ wall: [{ row: target.row!, col: target.col!, filled: false }] })"
            >
              Empty
            </Button>
          </div>
        </template>

        <!-- pattern line: color + count -->
        <template v-else-if="target.kind === 'line'">
          <div class="flex justify-between gap-2" style="--cell: 3rem">
            <button
              v-for="c in TILE_COLORS"
              :key="c"
              type="button"
              class="rounded-[20%] transition-transform active:scale-95"
              :class="lineColor === c ? 'ring-2 ring-foreground ring-offset-2 ring-offset-background' : ''"
              :aria-label="`${c} tile`"
              @click="pickLineColor(c)"
            >
              <Tile :color="c" class="w-(--cell)" />
            </button>
          </div>
          <div class="flex items-center justify-center gap-6">
            <Button
              variant="outline"
              size="icon"
              class="size-12 rounded-full"
              :disabled="lineCount <= 0"
              aria-label="One tile fewer"
              @click="lineCount--"
            >
              <Minus />
            </Button>
            <div class="w-16 text-center">
              <span class="font-display text-5xl font-semibold tabular-nums">{{ lineCount }}</span>
              <p class="text-xs text-muted-foreground">of {{ capacity }}</p>
            </div>
            <Button
              variant="outline"
              size="icon"
              class="size-12 rounded-full"
              :disabled="lineCount >= capacity || !lineColor"
              aria-label="One tile more"
              @click="lineCount++"
            >
              <Plus />
            </Button>
          </div>
          <Button size="lg" class="h-14 text-base" @click="applyLine">Set line</Button>
        </template>

        <!-- floor: rebuild the slot list -->
        <template v-else-if="target.kind === 'floor'">
          <div class="flex min-h-12 flex-wrap items-center gap-2">
            <button
              v-for="(item, i) in floorItems"
              :key="i"
              type="button"
              class="relative"
              :aria-label="`Remove ${item === 'first' ? 'chip' : item}`"
              @click="floorItems.splice(i, 1)"
            >
              <Tile v-if="item === 'first'" chip class="w-9" style="--cell: 2.25rem" />
              <Tile v-else :color="item" class="w-9" />
              <span
                class="absolute -right-1.5 -top-1.5 flex size-4 items-center justify-center rounded-full bg-foreground text-background"
              >
                <X class="size-3" />
              </span>
            </button>
            <p v-if="floorItems.length === 0" class="text-sm text-muted-foreground">Floor is empty</p>
          </div>
          <div>
            <p class="mb-2 text-xs text-muted-foreground">Add to floor</p>
            <div class="flex gap-2" style="--cell: 2.5rem">
              <button
                v-for="c in TILE_COLORS"
                :key="c"
                type="button"
                class="active:scale-95"
                :aria-label="`Add ${c}`"
                @click="floorItems.push(c)"
              >
                <Tile :color="c" class="w-(--cell)" />
              </button>
              <button
                type="button"
                class="active:scale-95"
                aria-label="Add first-player chip"
                :disabled="floorItems.includes('first')"
                :class="floorItems.includes('first') ? 'opacity-30' : ''"
                @click="floorItems.push('first')"
              >
                <Tile chip class="w-(--cell)" />
              </button>
            </div>
          </div>
          <Button size="lg" class="h-14 text-base" @click="apply({ floor: [...floorItems] })">
            Set floor
          </Button>
        </template>

        <!-- score: absolute value -->
        <template v-else>
          <div class="flex items-center justify-center gap-6">
            <Button
              variant="outline"
              size="icon"
              class="size-12 rounded-full"
              :disabled="score <= 0"
              aria-label="Score down"
              @click="score--"
            >
              <Minus />
            </Button>
            <span class="w-24 text-center font-display text-6xl font-semibold tabular-nums">{{
              score
            }}</span>
            <Button
              variant="outline"
              size="icon"
              class="size-12 rounded-full"
              aria-label="Score up"
              @click="score++"
            >
              <Plus />
            </Button>
          </div>
          <Button size="lg" class="h-14 text-base" @click="apply({ score })">Set score</Button>
        </template>
      </div>
    </DrawerContent>
  </Drawer>
</template>
