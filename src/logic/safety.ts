import type { GameState, OpponentData, RiichiSafetyResult, SafetyLabel, Suit, Tile, VisibleTileCount } from '../types'
import { tileKey, getSujiNumbers, getVisible, countVisibleTiles } from './tiles'

const LABEL_SCORE: Record<SafetyLabel, number> = {
  'safe': 0,
  'no-chance': 1,
  'suji': 2,
  'one-chance': 3,
  'ura-suji': 4,
  'honor-danger': 5,
  'danger': 6,
}

function worstLabel(a: SafetyLabel, b: SafetyLabel): SafetyLabel {
  return LABEL_SCORE[a] >= LABEL_SCORE[b] ? a : b
}

function isNoChance(suit: Suit, n: number, visible: VisibleTileCount): boolean {
  if (suit === 'z') return getVisible(suit, n, visible) >= 4

  const v = (x: number) => getVisible(suit, x, visible)

  if (v(n) >= 4) return true
  // right outer of ryanmen (n-2)(n-1): X=n-1, need n>=3
  if (n >= 3 && v(n - 1) >= 4) return true
  // left outer of ryanmen (n+1)(n+2): X=n+1, need n<=7
  if (n <= 7 && v(n + 1) >= 4) return true
  // right outer of ryanmen (n-3)(n-2): X=n-2, need n>=4
  if (n >= 4 && v(n - 2) >= 4) return true
  // left outer of ryanmen (n+1)(n+2) via X=n+2: need n<=6
  if (n <= 6 && v(n + 2) >= 4) return true

  return false
}

function isOneChance(suit: Suit, n: number, visible: VisibleTileCount): boolean {
  if (suit === 'z') return false

  const v = (x: number) => getVisible(suit, x, visible)

  if (n >= 3 && v(n - 1) >= 3) return true
  if (n <= 7 && v(n + 1) >= 3) return true
  if (n >= 4 && v(n - 2) >= 3) return true
  if (n <= 6 && v(n + 2) >= 3) return true

  return false
}

function calcSafetyLabel(
  tile: Tile,
  opponent: OpponentData,
  visible: VisibleTileCount,
): SafetyLabel {
  // 1. 現物（鳴かれて取り除かれた牌も含む）
  const allDiscarded = [...opponent.discards, ...opponent.calledDiscards]
  if (allDiscarded.some(d => tileKey(d) === tileKey(tile))) return 'safe'

  const { suit, number: n } = tile

  // 2. ノーチャンス
  if (isNoChance(suit, n, visible)) return 'no-chance'

  // 3. スジ（字牌には適用しない）
  const riichiTile = opponent.riichiDiscardIndex !== null
    ? opponent.discards[opponent.riichiDiscardIndex] ?? null
    : null
  if (suit !== 'z' && riichiTile?.suit === suit) {
    const sujiNums = getSujiNumbers(riichiTile.number)
    if (sujiNums.includes(n)) return 'suji'
  }

  // 4. ワンチャンス
  if (isOneChance(suit, n, visible)) return 'one-chance'

  // 5. 裏スジ（リーチ宣言前の捨て牌 D → D±3 が危険）
  // riichiDiscardIndex が判明している場合のみ適用（リーチ前の捨て牌を特定できるため）
  if (suit !== 'z' && opponent.riichiDiscardIndex !== null) {
    const preRiichiDiscards = opponent.discards.slice(0, opponent.riichiDiscardIndex)
    for (const d of preRiichiDiscards) {
      if (d.suit === suit && getSujiNumbers(d.number).includes(n)) return 'ura-suji'
    }
  }

  // 6. 字牌
  if (suit === 'z') return 'honor-danger'

  // 7. その他
  return 'danger'
}

function labelToReason(label: SafetyLabel, opponentId: string): string {
  const labelName: Record<SafetyLabel, string> = {
    'safe': '現物',
    'no-chance': 'ノーチャンス',
    'suji': 'スジ',
    'one-chance': 'ワンチャンス',
    'ura-suji': '裏スジ',
    'honor-danger': '字牌危険',
    'danger': '危険牌',
  }
  return `相手${opponentId}（リーチ）への${labelName[label]}`
}

export function calcRiichiSafety(
  tile: Tile,
  state: GameState,
  visible: VisibleTileCount,
): RiichiSafetyResult[] {
  const riichiOpponents = state.opponents.filter(o => o.isRiichi)
  if (riichiOpponents.length === 0) return []

  return riichiOpponents.map(opp => {
    const label = calcSafetyLabel(tile, opp, visible)
    return {
      opponentId: opp.id,
      label,
      reason: labelToReason(label, opp.id),
    }
  })
}

export function calcAllTilesSafety(
  state: GameState,
): { tile: Tile; results: RiichiSafetyResult[] }[] {
  const visible = countVisibleTiles(state)
  return state.myHand.map(tile => ({
    tile,
    results: calcRiichiSafety(tile, state, visible),
  }))
}

export { worstLabel, LABEL_SCORE }
