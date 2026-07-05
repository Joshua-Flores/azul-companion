import { lineCapacity, TILE_COLORS, type BoardState, type TileColor } from './types'
import { wallColForColor } from './wall'

/**
 * A pattern line can take `color` unless it holds a different color, is already
 * full, or that color already sits on the corresponding wall row.
 */
export function canPlaceOnLine(board: BoardState, line: number, color: TileColor): boolean {
  const pl = board.patternLines[line]!
  if (pl.color !== null && pl.color !== color) return false
  if (pl.count >= lineCapacity(line)) return false
  if (board.wall[line]![wallColForColor(line, color)]) return false
  return true
}

/** Legality of each of the 5 pattern lines for `color`. The floor is always legal. */
export function legalLines(board: BoardState, color: TileColor): boolean[] {
  return board.patternLines.map((_, line) => canPlaceOnLine(board, line, color))
}

/** Colors a given pattern line can currently take. */
export function legalColorsForLine(board: BoardState, line: number): TileColor[] {
  return TILE_COLORS.filter((color) => canPlaceOnLine(board, line, color))
}
