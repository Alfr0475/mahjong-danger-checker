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
  calledDiscards: Tile[]  // 鳴かれて捨て牌から取り除かれた牌（現物判定には使う、可視枚数カウントには使わない）
  melds: Meld[]
  isRiichi: boolean
  riichiDiscardIndex: number | null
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
  | 'omote-suji'
  | 'naka-suji'
  | 'kata-suji'
  | 'one-chance'
  | 'ura-suji'
  | 'matagi-suji'
  | 'aida-yonken'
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
