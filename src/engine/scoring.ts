import {
  FLOOR_PENALTIES,
  lineCapacity,
  TILE_COLORS,
  type BoardState,
  type FloorItem,
  type TileColor,
} from './types'
import { wallColForColor } from './wall'

export interface PlacementScore {
  horiz: number
  vert: number
  points: number
}

/**
 * Score for the tile at (row, col), which must already be set on `wall`:
 * (horizontal run if ≥ 2) + (vertical run if ≥ 2); exactly 1 if isolated on
 * both axes. Runs include the placed tile once per axis.
 */
export function scoreWallPlacement(wall: boolean[][], row: number, col: number): PlacementScore {
  let horiz = 1
  for (let c = col - 1; c >= 0 && wall[row]![c]; c--) horiz++
  for (let c = col + 1; c < 5 && wall[row]![c]; c++) horiz++

  let vert = 1
  for (let r = row - 1; r >= 0 && wall[r]![col]; r--) vert++
  for (let r = row + 1; r < 5 && wall[r]![col]; r++) vert++

  const points = (horiz >= 2 ? horiz : 0) + (vert >= 2 ? vert : 0)
  return { horiz, vert, points: points === 0 ? 1 : points }
}

export interface PlacementStep {
  kind: 'placement'
  /** Pattern line index the tile came from. */
  line: number
  color: TileColor
  row: number
  col: number
  horiz: number
  vert: number
  points: number
  /** Leftover tiles from the completed line that go to the discard box. */
  discardCount: number
  /** Running total after this step (not yet floor-adjusted). */
  runningScore: number
}

export interface FloorPenaltyItem {
  item: FloorItem
  penalty: number
}

export interface RoundResolution {
  steps: PlacementStep[]
  floorItems: FloorPenaltyItem[]
  floorPenalty: number
  scoreBefore: number
  /** Score after placements and floor penalties, floored at 0. */
  scoreAfter: number
  /** The board as it stands after wall-tiling: lines cleared, wall updated, floor emptied. */
  board: BoardState
  gameEnded: boolean
}

export function cloneBoard(board: BoardState): BoardState {
  return {
    patternLines: board.patternLines.map((pl) => ({ ...pl })),
    wall: board.wall.map((row) => [...row]),
    floor: [...board.floor],
    score: board.score,
  }
}

/**
 * Wall-tiling for one board, resolving completed pattern lines top to bottom
 * (placements earlier in the phase affect adjacency of later ones), then
 * itemized floor penalties. Pure — the input board is not mutated.
 */
export function computeRoundResolution(board: BoardState): RoundResolution {
  const next = cloneBoard(board)
  const steps: PlacementStep[] = []
  const scoreBefore = board.score
  let running = board.score

  for (let line = 0; line < 5; line++) {
    const pl = next.patternLines[line]!
    if (pl.color === null || pl.count < lineCapacity(line)) continue

    const color = pl.color
    const col = wallColForColor(line, color)
    next.wall[line]![col] = true
    const { horiz, vert, points } = scoreWallPlacement(next.wall, line, col)
    running += points
    steps.push({
      kind: 'placement',
      line,
      color,
      row: line,
      col,
      horiz,
      vert,
      points,
      discardCount: lineCapacity(line) - 1,
      runningScore: running,
    })
    next.patternLines[line] = { color: null, count: 0 }
  }

  const floorItems: FloorPenaltyItem[] = next.floor.map((item, i) => ({
    item,
    penalty: i < FLOOR_PENALTIES.length ? FLOOR_PENALTIES[i]! : 0,
  }))
  const floorPenalty = floorItems.reduce((sum, f) => sum + f.penalty, 0)
  next.floor = []

  next.score = Math.max(0, running - floorPenalty)

  return {
    steps,
    floorItems,
    floorPenalty,
    scoreBefore,
    scoreAfter: next.score,
    board: next,
    gameEnded: isGameEnd(next.wall),
  }
}

/** The game ends when any horizontal wall row is complete. */
export function isGameEnd(wall: boolean[][]): boolean {
  return wall.some((row) => row.every(Boolean))
}

export interface BonusBreakdown {
  /** Indices of complete horizontal rows (+2 each). */
  rows: number[]
  /** Indices of complete vertical columns (+7 each). */
  cols: number[]
  /** Colors with all 5 tiles placed (+10 each). */
  colors: TileColor[]
  rowPoints: number
  colPoints: number
  colorPoints: number
  total: number
}

export function computeEndBonuses(wall: boolean[][]): BonusBreakdown {
  const rows = [0, 1, 2, 3, 4].filter((r) => wall[r]!.every(Boolean))
  const cols = [0, 1, 2, 3, 4].filter((c) => wall.every((row) => row[c]))
  const colors = TILE_COLORS.filter((color) =>
    [0, 1, 2, 3, 4].every((row) => wall[row]![wallColForColor(row, color)]),
  )
  const rowPoints = rows.length * 2
  const colPoints = cols.length * 7
  const colorPoints = colors.length * 10
  return {
    rows,
    cols,
    colors,
    rowPoints,
    colPoints,
    colorPoints,
    total: rowPoints + colPoints + colorPoints,
  }
}
