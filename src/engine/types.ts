/** The five Azul tile colors. `teal` is the turquoise/"snowflake" tile. */
export const TILE_COLORS = ['blue', 'yellow', 'red', 'black', 'teal'] as const
export type TileColor = (typeof TILE_COLORS)[number]

/** A floor slot holds either a tile or the first-player chip. */
export type FloorItem = TileColor | 'first'

/** Penalty magnitudes for floor slots 1–7. Items beyond slot 7 cost nothing extra. */
export const FLOOR_PENALTIES = [1, 1, 2, 2, 2, 3, 3] as const

export interface PatternLine {
  /** null when the line is empty */
  color: TileColor | null
  count: number
}

/** Capacity of pattern line `i` (0-indexed) is `i + 1`. */
export const lineCapacity = (line: number) => line + 1

export interface BoardState {
  /** 5 staggered rows, index 0 = top (capacity 1). */
  patternLines: PatternLine[]
  /** 5×5; true = tile placed. The color at (r,c) is fixed by the standard pattern. */
  wall: boolean[][]
  floor: FloorItem[]
  score: number
}

export interface GameState {
  playerNames: string[]
  boards: BoardState[]
  /** 1-based round counter. */
  round: number
  /** Holder of the [1] chip this round; null while it sits in the center. */
  firstPlayer: number | null
  finished: boolean
}
