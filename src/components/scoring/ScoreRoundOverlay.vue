<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { X } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import Wall from '@/components/board/Wall.vue'
import Tile from '@/components/board/Tile.vue'
import { buildRoundWalkthrough, type WalkStep } from '@/engine/walkthrough'
import type { GameState } from '@/engine/types'

const props = defineProps<{
  state: GameState
}>()

const emit = defineEmits<{
  /** Step-through finished — append the RoundScored event. */
  commit: []
  /** Aborted — nothing changes. */
  close: []
}>()

const walkthrough = buildRoundWalkthrough(props.state)
const index = ref(0)
const autoPlay = ref(false)

const step = computed<WalkStep | null>(() => walkthrough.steps[index.value] ?? null)
const atEnd = computed(() => index.value >= walkthrough.steps.length)
const playerName = (p: number) => props.state.playerNames[p] ?? `Player ${p + 1}`

function advance() {
  if (atEnd.value) {
    emit('commit')
  } else {
    index.value++
  }
}

// Auto-play: advance on a timer, but never past the final confirm.
let timer: number | null = null
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
watch(
  autoPlay,
  (on) => {
    if (timer) window.clearInterval(timer)
    timer = null
    if (on) {
      timer = window.setInterval(() => {
        if (atEnd.value) {
          autoPlay.value = false
        } else {
          index.value++
        }
      }, reducedMotion ? 3200 : 2400)
    }
  },
)
onBeforeUnmount(() => {
  if (timer) window.clearInterval(timer)
})

const pointsParts = computed(() => {
  if (step.value?.kind !== 'placement') return ''
  const s = step.value.step
  const parts: string[] = []
  if (s.horiz >= 2) parts.push(`${s.horiz} across`)
  if (s.vert >= 2) parts.push(`${s.vert} down`)
  return parts.length ? `${parts.join(' + ')} = ${s.points}` : `isolated = 1`
})

const choreography = computed(() => {
  const s = step.value
  if (!s) return ''
  if (s.kind === 'placement') {
    const discards =
      s.step.discardCount > 0
        ? ` Discard the other ${s.step.discardCount === 1 ? 'tile' : `${s.step.discardCount} tiles`}.`
        : ''
    return `Move the ${s.step.color} tile from line ${s.step.line + 1} to the wall.${discards}`
  }
  if (s.kind === 'floor') {
    return s.hasChip
      ? 'Clear your floor line. Keep the [1] chip — you start next round.'
      : 'Clear your floor line.'
  }
  return s.placements === 0 ? 'No completed lines this round.' : 'Board resolved.'
})
</script>

<template>
  <div class="fixed inset-0 z-50 flex flex-col bg-background">
    <!-- header -->
    <header class="flex items-center justify-between px-4 pt-[max(env(safe-area-inset-top),0.75rem)]">
      <p class="text-sm font-medium text-muted-foreground">
        Scoring round {{ walkthrough.round }}
      </p>
      <Button variant="ghost" size="icon" aria-label="Cancel scoring" @click="emit('close')">
        <X />
      </Button>
    </header>

    <!-- tappable body -->
    <button
      type="button"
      class="flex flex-1 flex-col items-center justify-center gap-6 px-6 text-left"
      @click="advance"
    >
      <template v-if="step">
        <p class="font-display text-2xl font-semibold">{{ playerName(step.player) }}</p>

        <div style="--cell: clamp(2.25rem, 11vw, 3.5rem); --gap: 0.3rem">
          <Wall
            :wall="step.wall"
            :highlight="step.kind === 'placement' ? new Set(step.highlight) : undefined"
            :pulse="step.kind === 'placement' ? `${step.step.row},${step.step.col}` : null"
          />
        </div>

        <!-- placement step -->
        <div v-if="step.kind === 'placement'" class="flex flex-col items-center gap-2">
          <p :key="`pts-${index}`" class="font-display text-3xl font-semibold tabular-nums animate-in fade-in slide-in-from-bottom-2">
            {{ pointsParts }}
          </p>
          <p class="text-center text-sm text-muted-foreground">{{ choreography }}</p>
          <p class="text-sm tabular-nums text-muted-foreground">
            running total
            <span :key="step.scoreSoFar" class="inline-block font-semibold text-foreground animate-in fade-in slide-in-from-bottom-1">{{ step.scoreSoFar }}</span>
          </p>
        </div>

        <!-- floor step -->
        <div v-else-if="step.kind === 'floor'" class="flex flex-col items-center gap-3">
          <div class="flex flex-wrap items-end justify-center gap-2">
            <div v-for="(f, i) in step.items" :key="i" class="flex flex-col items-center gap-1">
              <span class="text-xs tabular-nums text-muted-foreground">{{ f.penalty > 0 ? `−${f.penalty}` : '·' }}</span>
              <Tile v-if="f.item === 'first'" chip class="w-8" style="--cell: 2rem" />
              <Tile v-else :color="f.item" class="w-8" />
            </div>
          </div>
          <p class="font-display text-3xl font-semibold tabular-nums animate-in fade-in slide-in-from-bottom-2">
            −{{ step.penalty }}
          </p>
          <p class="text-center text-sm text-muted-foreground">{{ choreography }}</p>
          <p class="text-sm tabular-nums text-muted-foreground">
            {{ step.scoreBefore }} − {{ step.penalty }} →
            <span class="font-semibold text-foreground">{{ step.scoreAfter }}</span>
          </p>
        </div>

        <!-- per-player summary -->
        <div v-else class="flex flex-col items-center gap-2">
          <p class="font-display text-3xl font-semibold tabular-nums">
            {{ step.scoreBefore }} → {{ step.scoreAfter }}
          </p>
          <p class="text-center text-sm text-muted-foreground">{{ choreography }}</p>
        </div>

        <p class="text-xs text-muted-foreground/70">tap to continue</p>
      </template>

      <!-- final confirm -->
      <template v-else>
        <p class="font-display text-2xl font-semibold">
          Round {{ walkthrough.round }} complete
        </p>
        <p v-if="walkthrough.gameEnded" class="text-center text-sm text-muted-foreground">
          A wall row is complete — this was the final round. Bonuses up next.
        </p>
        <p v-else-if="walkthrough.starter !== null" class="text-center text-sm text-muted-foreground">
          {{ playerName(walkthrough.starter) }} holds the [1] chip and starts round
          {{ walkthrough.round + 1 }}. Refill the factories.
        </p>
        <p v-else class="text-center text-sm text-muted-foreground">
          Refill the factories for round {{ walkthrough.round + 1 }}.
        </p>
        <p class="text-xs text-muted-foreground/70">tap to confirm</p>
      </template>
    </button>

    <!-- footer -->
    <footer
      class="flex items-center justify-between px-6 pb-[max(env(safe-area-inset-bottom),1rem)] pt-2"
    >
      <label class="flex items-center gap-2 text-sm text-muted-foreground">
        <Switch v-model="autoPlay" aria-label="Auto-play" />
        auto-play
      </label>
      <p class="text-sm tabular-nums text-muted-foreground">
        {{ Math.min(index + 1, walkthrough.steps.length) }} / {{ walkthrough.steps.length }}
      </p>
    </footer>
  </div>
</template>
