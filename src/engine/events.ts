import type { FloorItem, TileColor } from './types'

/** Direct-edit escape hatch payload. Only the provided fields are applied. */
export interface CorrectionPatch {
  wall?: { row: number; col: number; filled: boolean }[]
  patternLines?: { line: number; color: TileColor | null; count: number }[]
  /** Replaces the whole floor line. */
  floor?: FloorItem[]
  /** Sets the score absolutely. */
  score?: number
}

export type GameEvent =
  | { type: 'GameStarted'; players: string[]; at: number }
  | {
      type: 'DraftLogged'
      player: number
      color: TileColor
      count: number
      /** Pattern line index 0–4, or a deliberate dump to the floor. */
      target: number | 'floor'
      at: number
    }
  | { type: 'FirstPlayerTaken'; player: number; at: number }
  | { type: 'RoundScored'; at: number }
  | { type: 'ManualCorrection'; player: number; patch: CorrectionPatch; at: number }

export type GameEventType = GameEvent['type']
