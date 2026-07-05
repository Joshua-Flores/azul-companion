<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Minus, Plus } from 'lucide-vue-next'
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer'
import { Button } from '@/components/ui/button'
import Tile from '@/components/board/Tile.vue'
import { canPlaceOnLine } from '@/engine/legality'
import { lineCapacity, TILE_COLORS, type BoardState, type TileColor } from '@/engine/types'

const props = defineProps<{
  open: boolean
  board: BoardState | null
  playerName: string
  /** Pattern line index or a deliberate floor dump. */
  target: number | 'floor' | null
}>()

const emit = defineEmits<{
  'update:open': [open: boolean]
  log: [color: TileColor, count: number]
  /** Live selection so the board behind can gray illegal lines. */
  colorChange: [color: TileColor | null]
}>()

const color = ref<TileColor | null>(null)
const count = ref(1)

watch(
  () => props.open,
  (open) => {
    if (open) {
      color.value = null
      count.value = 1
    } else {
      emit('colorChange', null)
    }
  },
)

watch(color, (c) => emit('colorChange', c))

const isLegal = (c: TileColor) =>
  props.target === 'floor' ||
  props.target === null ||
  !props.board ||
  canPlaceOnLine(props.board, props.target, c)

const space = computed(() => {
  if (props.target === 'floor' || props.target === null || !props.board) return Infinity
  return lineCapacity(props.target) - props.board.patternLines[props.target]!.count
})

const overflow = computed(() =>
  space.value === Infinity ? 0 : Math.max(0, count.value - space.value),
)

const title = computed(() =>
  props.target === 'floor' ? 'To the floor' : props.target !== null ? `Line ${props.target + 1}` : '',
)

const subtitle = computed(() => {
  if (props.target === 'floor' || props.target === null || !props.board) {
    return `${props.playerName} · tiles go straight to the floor line`
  }
  const pl = props.board.patternLines[props.target]!
  return `${props.playerName} · ${pl.count} of ${lineCapacity(props.target)} filled`
})

/** Tap a color to select it; tap it again to add one more tile. */
function tapColor(c: TileColor) {
  if (!isLegal(c)) return
  if (color.value === c) {
    count.value = Math.min(20, count.value + 1)
  } else {
    color.value = c
    count.value = 1
  }
}

function confirm() {
  if (!color.value) return
  emit('log', color.value, count.value)
  emit('update:open', false)
}
</script>

<template>
  <Drawer :open="open" @update:open="(v: boolean) => emit('update:open', v)">
    <DrawerContent class="pb-[max(env(safe-area-inset-bottom),1rem)]">
      <DrawerHeader class="pb-2">
        <DrawerTitle class="font-display">{{ title }}</DrawerTitle>
        <DrawerDescription>{{ subtitle }}</DrawerDescription>
      </DrawerHeader>

      <div class="flex flex-col gap-5 px-4">
        <!-- color picker: illegal colors for this line are disabled -->
        <div class="flex justify-between gap-2" style="--cell: 3.25rem">
          <button
            v-for="c in TILE_COLORS"
            :key="c"
            type="button"
            class="relative rounded-[20%] transition-transform active:scale-95"
            :class="[
              !isLegal(c) ? 'opacity-25 grayscale' : '',
              color === c ? 'scale-105 ring-2 ring-foreground ring-offset-2 ring-offset-background rounded-[18%]' : '',
            ]"
            :disabled="!isLegal(c)"
            :aria-label="`${c} tile`"
            @click="tapColor(c)"
          >
            <Tile :color="c" class="w-(--cell)" />
          </button>
        </div>

        <!-- count stepper -->
        <div class="flex items-center justify-center gap-6">
          <Button
            variant="outline"
            size="icon"
            class="size-12 rounded-full"
            :disabled="!color || count <= 1"
            aria-label="One tile fewer"
            @click="count--"
          >
            <Minus />
          </Button>
          <div class="w-16 text-center">
            <span class="font-display text-5xl font-semibold tabular-nums">{{ count }}</span>
            <p class="text-xs text-muted-foreground">{{ count === 1 ? 'tile' : 'tiles' }}</p>
          </div>
          <Button
            variant="outline"
            size="icon"
            class="size-12 rounded-full"
            :disabled="!color || count >= 20"
            aria-label="One tile more"
            @click="count++"
          >
            <Plus />
          </Button>
        </div>

        <p v-if="overflow > 0" class="text-center text-sm text-muted-foreground">
          Line takes {{ space }} — {{ overflow }} will spill to the floor
        </p>

        <Button size="lg" class="h-14 text-base" :disabled="!color" @click="confirm">
          Log {{ color ? `${count} ${color}` : 'tiles' }}
        </Button>
      </div>
    </DrawerContent>
  </Drawer>
</template>
