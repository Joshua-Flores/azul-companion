import type { GameEvent } from './events'
import { canPlaceOnLine } from './legality'
import { computeEndBonuses, computeRoundResolution, isGameEnd } from './scoring'
import { lineCapacity, type BoardState, type GameState } from './types'

export function emptyBoard(): BoardState {
  return {
    patternLines: Array.from({ length: 5 }, () => ({ color: null, count: 0 })),
    wall: Array.from({ length: 5 }, () => Array<boolean>(5).fill(false)),
    floor: [],
    score: 0,
  }
}

export function initialState(players: string[]): GameState {
  return {
    playerNames: [...players],
    boards: players.map(() => emptyBoard()),
    round: 1,
    firstPlayer: null,
    finished: false,
  }
}

/**
 * Apply one event to a state, mutating it. Total: malformed or out-of-context
 * events degrade gracefully (spill to floor, clamp, or no-op) rather than
 * throwing, so that undoing a mid-history event always refolds cleanly.
 */
function applyEvent(state: GameState, event: GameEvent): GameState {
  switch (event.type) {
    case 'GameStarted':
      return initialState(event.players)

    case 'DraftLogged': {
      const board = state.boards[event.player]
      if (!board || state.finished) return state
      const count = Math.max(1, Math.floor(event.count))

      if (event.target === 'floor' || !canPlaceOnLine(board, event.target, event.color)) {
        // Deliberate dump — or an event made illegal by an earlier undo/correction.
        for (let i = 0; i < count; i++) board.floor.push(event.color)
        return state
      }

      const line = event.target
      const pl = board.patternLines[line]!
      const space = lineCapacity(line) - pl.count
      const placed = Math.min(space, count)
      board.patternLines[line] = { color: event.color, count: pl.count + placed }
      for (let i = 0; i < count - placed; i++) board.floor.push(event.color)
      return state
    }

    case 'FirstPlayerTaken': {
      const board = state.boards[event.player]
      if (!board || state.finished || state.firstPlayer !== null) return state
      state.firstPlayer = event.player
      board.floor.push('first')
      return state
    }

    case 'RoundScored': {
      if (state.finished) return state
      for (let p = 0; p < state.boards.length; p++) {
        state.boards[p] = computeRoundResolution(state.boards[p]!).board
      }
      state.finished = state.boards.some((b) => isGameEnd(b.wall))
      if (state.finished) {
        for (const board of state.boards) {
          board.score += computeEndBonuses(board.wall).total
        }
      } else {
        state.round += 1
        state.firstPlayer = null
      }
      return state
    }

    case 'ManualCorrection': {
      const board = state.boards[event.player]
      if (!board) return state
      const { patch } = event
      for (const w of patch.wall ?? []) {
        if (w.row >= 0 && w.row < 5 && w.col >= 0 && w.col < 5) {
          board.wall[w.row]![w.col] = w.filled
        }
      }
      for (const p of patch.patternLines ?? []) {
        if (p.line < 0 || p.line > 4) continue
        const count = Math.max(0, Math.min(lineCapacity(p.line), p.count))
        board.patternLines[p.line] =
          p.color === null || count === 0 ? { color: null, count: 0 } : { color: p.color, count }
      }
      if (patch.floor) {
        board.floor = [...patch.floor]
        // Keep the chip-holder bookkeeping consistent with the corrected floor.
        if (state.firstPlayer === event.player && !patch.floor.includes('first')) {
          state.firstPlayer = null
        } else if (patch.floor.includes('first') && state.firstPlayer === null) {
          state.firstPlayer = event.player
        }
      }
      if (patch.score !== undefined) {
        board.score = Math.max(0, Math.floor(patch.score))
      }
      return state
    }
  }
}

/** Fold the full event log into a game state; null until a GameStarted exists. */
export function foldEvents(events: GameEvent[]): GameState | null {
  let state: GameState | null = null
  for (const event of events) {
    if (event.type === 'GameStarted') {
      state = initialState(event.players)
    } else if (state) {
      state = applyEvent(state, event)
    }
  }
  return state
}
