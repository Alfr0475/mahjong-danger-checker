export type Suit = 'm' | 'p' | 's' | 'z'

export type Tile = {
  suit: Suit
  number: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9
}

export type MeldType = 'pon' | 'chi' | 'kan' | 'added-kan' | 'closed-kan'

export type Meld = {
  type: MeldType
  tiles: Tile[]
}

export type GameSettings = {
  players: 3 | 4
  allowKuitan: boolean
  allowAttozuke: boolean
}

export const DEFAULT_SETTINGS: GameSettings = {
  players: 4,
  allowKuitan: true,
  allowAttozuke: true,
}

export type OpponentId = 'A' | 'B' | 'C'

export type OpponentData = {
  id: OpponentId
  discards: Tile[]
  melds: Meld[]
  isRiichi: boolean
  riichiDiscard: Tile | null
  nukedNorthCount: number
}

export type GameState = {
  settings: GameSettings
  myHand: Tile[]
  myNukedNorth: number
  opponents: OpponentData[]
  doraIndicators: Tile[]
}

export type VisibleTileCount = Map<string, number>

export type SafetyLabel =
  | 'safe'
  | 'no-chance'
  | 'suji'
  | 'one-chance'
  | 'honor-danger'
  | 'danger'

export type RiichiSafetyResult = {
  opponentId: OpponentId
  label: SafetyLabel
  reason: string
}

export type DangerLevel = 'safe' | 'caution' | 'warning' | 'danger'

export type DangerResult = {
  tile: Tile
  level: DangerLevel
  reasons: string[]
}

export type PossibleHand = {
  name: string
  dangerNote: string
}

export type HandEstimationResult = {
  opponentId: OpponentId
  possibleHands: PossibleHand[]
}

export type ActiveTab = 'self' | 'A' | 'B' | 'C'

export type OverlayType =
  | { kind: 'none' }
  | { kind: 'tile-detail'; tile: Tile }
  | { kind: 'riichi-select'; opponentId: OpponentId }
  | { kind: 'meld-input'; opponentId: OpponentId }
  | { kind: 'dora-select' }
  | { kind: 'reset-confirm'; pendingPlayers: 3 | 4 }
  | { kind: 'start-game' }

export type AppState = {
  gameState: GameState
  activeTab: ActiveTab
  overlay: OverlayType
  currentTurn: ActiveTab | null
}
