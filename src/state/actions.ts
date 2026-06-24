import type { Meld, OpponentId, ActiveTab, OverlayType, GameSettings, Tile } from '../types'

export type Action =
  | { type: 'ADD_TILE_TO_HAND'; tile: Tile }
  | { type: 'REMOVE_TILE_FROM_HAND'; index: number }
  | { type: 'ADD_DISCARD'; opponentId: OpponentId; tile: Tile }
  | { type: 'ADD_MELD'; opponentId: OpponentId; meld: Meld }
  | { type: 'SET_RIICHI'; opponentId: OpponentId }
  | { type: 'SET_RIICHI_DISCARD_INDEX'; opponentId: OpponentId; index: number }
  | { type: 'CLEAR_RIICHI'; opponentId: OpponentId }
  | { type: 'NUKE_NORTH'; opponentId: OpponentId }
  | { type: 'NUKE_NORTH_SELF' }
  | { type: 'ADD_DORA_INDICATOR'; tile: Tile }
  | { type: 'REMOVE_DORA_INDICATOR'; index: number }
  | { type: 'UPDATE_SETTINGS'; settings: GameSettings }
  | { type: 'RESET_GAME' }
  | { type: 'CHANGE_PLAYERS'; players: 3 | 4 }
  | { type: 'SET_ACTIVE_TAB'; tab: ActiveTab }
  | { type: 'OPEN_OVERLAY'; overlay: OverlayType }
  | { type: 'CLOSE_OVERLAY' }
  | { type: 'START_GAME'; startingPlayer: ActiveTab }
  | { type: 'DISCARD_FROM_HAND'; index: number }
  | { type: 'NEXT_ROUND' }
