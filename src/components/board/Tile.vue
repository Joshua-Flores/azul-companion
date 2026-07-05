<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import type { TileColor } from '@/engine/types'
import { cn } from '@/lib/utils'

const props = defineProps<{
  /** Tile color; omit/null for an empty slot. */
  color?: TileColor | null
  /** Faint rendering of the wall's fixed color pattern. */
  ghost?: boolean
  /** Render the first-player chip instead of a tile. */
  chip?: boolean
  class?: HTMLAttributes['class']
}>()

// The only place in the app the five tile colors are used.
const solid: Record<TileColor, string> = {
  blue: 'bg-tile-blue',
  yellow: 'bg-tile-yellow',
  red: 'bg-tile-red',
  black: 'bg-tile-black',
  teal: 'bg-tile-teal',
}
</script>

<template>
  <span
    v-if="chip"
    :class="
      cn(
        'flex aspect-square items-center justify-center rounded-full border-2 border-foreground/70 bg-background font-display text-[length:calc(var(--cell,2.5rem)*0.45)] font-semibold leading-none text-foreground',
        props.class,
      )
    "
    >1</span
  >
  <span
    v-else-if="color && !ghost"
    :class="cn('relative aspect-square overflow-hidden rounded-[18%] shadow-sm', solid[color], props.class)"
  >
    <!-- ceramic gloss -->
    <span
      class="pointer-events-none absolute inset-0 rounded-[18%] bg-gradient-to-br from-white/45 via-white/10 to-transparent"
    />
    <span class="pointer-events-none absolute inset-0 rounded-[18%] ring-1 ring-inset ring-black/15" />
  </span>
  <span
    v-else-if="color && ghost"
    :class="cn('relative aspect-square rounded-[18%] border border-border', props.class)"
  >
    <span :class="cn('absolute inset-[12%] rounded-[18%] opacity-25', solid[color])" />
  </span>
  <span
    v-else
    :class="cn('aspect-square rounded-[18%] border border-border bg-foreground/[0.04]', props.class)"
  />
</template>
