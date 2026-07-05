import type { GameEvent } from './events'
import { foldEvents } from './fold'
import { canPlaceOnLine } from './legality'
import { lineCapacity, type GameState } from './types'

export interface DescribedEvent {
  index: number
  event: GameEvent
  round: number
  text: string
}

/**
 * Plain-language history, e.g. `took 3 red → line 4 · 1 to floor`.
 * Walks the log with an incremental fold so round numbers, overflow counts and
 * score deltas reflect the state each event actually applied to.
 */
export function describeEvents(events: GameEvent[]): DescribedEvent[] {
  const out: DescribedEvent[] = []
  let state: GameState | null = null

  for (let i = 0; i < events.length; i++) {
    const event = events[i]!
    const round = state?.round ?? 1
    const name = (p: number) => state?.playerNames[p] ?? `Player ${p + 1}`
    let text: string

    switch (event.type) {
      case 'GameStarted':
        text = `Game started · ${event.players.join(', ')}`
        break

      case 'DraftLogged': {
        const board = state?.boards[event.player]
        const took = `${name(event.player)} took ${event.count} ${event.color}`
        if (event.target === 'floor') {
          text = `${took} → floor`
        } else if (board && !canPlaceOnLine(board, event.target, event.color)) {
          text = `${took} → floor (line ${event.target + 1} unavailable)`
        } else {
          const space = board
            ? lineCapacity(event.target) - board.patternLines[event.target]!.count
            : event.count
          const overflow = Math.max(0, event.count - space)
          text = `${took} → line ${event.target + 1}`
          if (overflow > 0) text += ` · ${overflow} to floor`
        }
        break
      }

      case 'FirstPlayerTaken':
        text = `${name(event.player)} took the [1] chip`
        break

      case 'RoundScored': {
        const before = state
        const after = foldEvents(events.slice(0, i + 1))
        if (before && after) {
          const deltas = before.playerNames
            .map((n, p) => {
              const d = after.boards[p]!.score - before.boards[p]!.score
              return `${n} ${d >= 0 ? '+' : ''}${d}`
            })
            .join(' · ')
          text = `Round ${before.round} scored · ${deltas}`
        } else {
          text = 'Round scored'
        }
        break
      }

      case 'ManualCorrection':
        text = `${name(event.player)}'s board corrected by hand`
        break
    }

    out.push({ index: i, event, round, text })
    state = foldEvents(events.slice(0, i + 1))
  }

  return out
}
