<script setup lang="ts">
import { ref } from 'vue'
import { Moon, Sun } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import Tile from '@/components/board/Tile.vue'
import { TILE_COLORS } from '@/engine/types'

defineProps<{
  /** A saved game exists and can be resumed. */
  resumable: { round: number; players: string[] } | null
  dark: boolean
}>()

const emit = defineEmits<{
  start: [players: string[]]
  resume: []
  discard: []
  toggleDark: []
}>()

const count = ref(2)
const names = ref(['', '', '', ''])

function start() {
  emit(
    'start',
    Array.from({ length: count.value }, (_, i) => names.value[i]?.trim() || `Player ${i + 1}`),
  )
}
</script>

<template>
  <div
    class="mx-auto flex min-h-svh w-full max-w-md flex-col gap-8 px-6 pb-[max(env(safe-area-inset-bottom),1.5rem)] pt-[max(env(safe-area-inset-top),2.5rem)]"
  >
    <header class="relative text-center">
      <button
        type="button"
        class="absolute right-0 top-0 rounded-full p-2 text-muted-foreground"
        aria-label="Toggle lamp-lit mode"
        @click="emit('toggleDark')"
      >
        <Moon v-if="!dark" class="size-5" />
        <Sun v-else class="size-5" />
      </button>
      <div class="mb-3 flex justify-center gap-1.5" style="--cell: 1.6rem">
        <Tile v-for="c in TILE_COLORS" :key="c" :color="c" class="w-(--cell)" />
      </div>
      <h1 class="font-display text-4xl font-semibold">Grout</h1>
      <p class="mt-2 text-sm text-muted-foreground">
        Companion scorekeeper for Azul. Mirrors your board, does the math.
      </p>
    </header>

    <!-- resume banner -->
    <section v-if="resumable" class="rounded-2xl border bg-card p-4">
      <p class="text-sm font-medium">Game in progress</p>
      <p class="mt-0.5 text-sm text-muted-foreground">
        Round {{ resumable.round }} · {{ resumable.players.join(', ') }}
      </p>
      <div class="mt-3 grid grid-cols-2 gap-2">
        <Button @click="emit('resume')">Continue</Button>
        <Button variant="outline" @click="emit('discard')">Discard</Button>
      </div>
    </section>

    <section class="flex flex-col gap-6">
      <div>
        <p class="mb-2 text-sm font-medium">Boards on this device</p>
        <div class="grid grid-cols-4 gap-2">
          <Button
            v-for="n in 4"
            :key="n"
            :variant="count === n ? 'default' : 'outline'"
            class="h-14 font-display text-xl"
            @click="count = n"
          >
            {{ n }}
          </Button>
        </div>
        <p class="mt-2 text-xs text-muted-foreground">
          Most tables: one phone per player, one board each.
        </p>
      </div>

      <div class="flex flex-col gap-2">
        <input
          v-for="i in count"
          :key="i"
          v-model="names[i - 1]"
          type="text"
          :placeholder="`Player ${i}`"
          enterkeyhint="done"
          class="h-12 rounded-lg border border-input bg-card px-4 text-base outline-none focus:ring-2 focus:ring-ring"
        />
      </div>

      <Button size="lg" class="h-14 text-base" @click="start">Start game</Button>
    </section>
  </div>
</template>
