import { TILE_COLORS, type TileColor } from './types'

/**
 * Standard-side wall pattern: row 0 reads blue→yellow→red→black→teal and each
 * row below shifts one column right (the classic azulejo diagonal).
 */
export function wallColorAt(row: number, col: number): TileColor {
  return TILE_COLORS[(col - row + 5) % 5]!
}

/** Column where `color` lives on wall row `row`. */
export function wallColForColor(row: number, color: TileColor): number {
  return (TILE_COLORS.indexOf(color) + row) % 5
}
