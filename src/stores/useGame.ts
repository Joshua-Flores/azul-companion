import { computed, ref, watch } from 'vue'
import type { CorrectionPatch, GameEvent } from '@/engine/events'
import { foldEvents } from '@/engine/fold'
import { describeEvents } from '@/engine/describe'
import type { TileColor } from '@/engine/types'

const STORAGE_KEY = 'azul-companion:v1:game'

function loadEvents(): GameEvent[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as GameEvent[]) : []
  } catch {
    return []
  }
}

/** Module-level singleton: every component sees the same event log. */
const events = ref<GameEvent[]>(loadEvents())

watch(
  events,
  (log) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(log))
    } catch {
      // Storage full or unavailable — the in-memory game still works.
    }
  },
  { deep: true },
)

/** Folded canonical state; null when no game has been started. */
const state = computed(() => foldEvents(events.value))

const history = computed(() => describeEvents(events.value))

function append(event: GameEvent) {
  events.value = [...events.value, event]
}

export function useGame() {
  return {
    events,
    state,
    history,

    newGame(players: string[]) {
      events.value = [{ type: 'GameStarted', players, at: Date.now() }]
    },

    abandonGame() {
      events.value = []
    },

    logDraft(player: number, color: TileColor, count: number, target: number | 'floor') {
      append({ type: 'DraftLogged', player, color, count, target, at: Date.now() })
    },

    takeFirstPlayer(player: number) {
      append({ type: 'FirstPlayerTaken', player, at: Date.now() })
    },

    scoreRound() {
      append({ type: 'RoundScored', at: Date.now() })
    },

    correct(player: number, patch: CorrectionPatch) {
      append({ type: 'ManualCorrection', player, patch, at: Date.now() })
    },

    /** Undo = remove the event and refold. GameStarted (index 0) is not undoable. */
    undo(index: number) {
      if (index <= 0 || index >= events.value.length) return
      events.value = events.value.filter((_, i) => i !== index)
    },

    undoLast() {
      if (events.value.length > 1) {
        events.value = events.value.slice(0, -1)
      }
    },
  }
}
