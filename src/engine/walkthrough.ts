import {
  computeRoundResolution,
  type FloorPenaltyItem,
  type PlacementStep,
} from './scoring'
import type { GameState } from './types'

export interface WalkStepPlacement {
  kind: 'placement'
  player: number
  step: PlacementStep
  /** Wall snapshot with this tile (and earlier ones) placed. */
  wall: boolean[][]
  /** Run cells to highlight, as "r,c" keys. */
  highlight: string[]
  scoreSoFar: number
}

export interface WalkStepFloor {
  kind: 'floor'
  player: number
  wall: boolean[][]
  items: FloorPenaltyItem[]
  penalty: number
  scoreBefore: number
  scoreAfter: number
  hasChip: boolean
}

export interface WalkStepSummary {
  kind: 'summary'
  player: number
  wall: boolean[][]
  scoreBefore: number
  scoreAfter: number
  placements: number
}

export type WalkStep = WalkStepPlacement | WalkStepFloor | WalkStepSummary

export interface RoundWalkthrough {
  steps: WalkStep[]
  gameEnded: boolean
  /** Chip holder — starts the next round. */
  starter: number | null
  round: number
}

function collectRun(wall: boolean[][], row: number, col: number): string[] {
  const cells = new Set<string>([`${row},${col}`])
  let horiz = 1
  for (let c = col - 1; c >= 0 && wall[row]![c]; c--) horiz++
  for (let c = col + 1; c < 5 && wall[row]![c]; c++) horiz++
  let vert = 1
  for (let r = row - 1; r >= 0 && wall[r]![col]; r--) vert++
  for (let r = row + 1; r < 5 && wall[r]![col]; r++) vert++

  if (horiz >= 2) {
    for (let c = col - 1; c >= 0 && wall[row]![c]; c--) cells.add(`${row},${c}`)
    for (let c = col + 1; c < 5 && wall[row]![c]; c++) cells.add(`${row},${c}`)
  }
  if (vert >= 2) {
    for (let r = row - 1; r >= 0 && wall[r]![col]; r--) cells.add(`${r},${col}`)
    for (let r = row + 1; r < 5 && wall[r]![col]; r++) cells.add(`${r},${col}`)
  }
  return [...cells]
}

/**
 * Flattens round scoring into a tap-through sequence: every player's
 * placements in resolution order (lines 1→5), then their floor penalties,
 * then a per-player summary. Pure preview — commit RoundScored separately.
 */
export function buildRoundWalkthrough(state: GameState): RoundWalkthrough {
  const steps: WalkStep[] = []
  let gameEnded = false

  state.boards.forEach((board, player) => {
    const res = computeRoundResolution(board)
    const wall = board.wall.map((row) => [...row])

    for (const step of res.steps) {
      wall[step.row]![step.col] = true
      steps.push({
        kind: 'placement',
        player,
        step,
        wall: wall.map((row) => [...row]),
        highlight: collectRun(wall, step.row, step.col),
        scoreSoFar: step.runningScore,
      })
    }

    const wallDone = wall.map((row) => [...row])
    const lastRunning = res.steps.length
      ? res.steps[res.steps.length - 1]!.runningScore
      : board.score

    if (board.floor.length > 0) {
      steps.push({
        kind: 'floor',
        player,
        wall: wallDone,
        items: res.floorItems,
        penalty: res.floorPenalty,
        scoreBefore: lastRunning,
        scoreAfter: res.scoreAfter,
        hasChip: board.floor.includes('first'),
      })
    }

    steps.push({
      kind: 'summary',
      player,
      wall: wallDone,
      scoreBefore: board.score,
      scoreAfter: res.scoreAfter,
      placements: res.steps.length,
    })

    if (res.gameEnded) gameEnded = true
  })

  return { steps, gameEnded, starter: state.firstPlayer, round: state.round }
}
