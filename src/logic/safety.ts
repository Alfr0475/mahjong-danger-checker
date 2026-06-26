import type { GameState, OpponentData, RiichiSafetyResult, SafetyLabel, Suit, Tile, VisibleTileCount } from '../types'
import { tileKey, getSujiNumbers, getVisible, countVisibleTiles, getPositionLabel } from './tiles'

export const LABEL_SCORE: Record<SafetyLabel, number> = {
  'safe': 0,
  'no-chance': 1,
  'omote-suji': 2,
  'naka-suji': 3,
  'kata-suji': 4,
  'one-chance': 5,
  'ura-suji': 6,
  'matagi-suji': 7,
  'aida-yonken': 8,
  'honor-danger': 9,
  'danger': 10,
}

function worstLabel(a: SafetyLabel, b: SafetyLabel): SafetyLabel {
  return LABEL_SCORE[a] >= LABEL_SCORE[b] ? a : b
}

function isNoChance(suit: Suit, n: number, visible: VisibleTileCount): boolean {
  if (suit === 'z') return getVisible(suit, n, visible) >= 4

  const v = (x: number) => getVisible(suit, x, visible)

  if (v(n) >= 4) return true

  // ノーチャンスはすべてのシュンツ待ちが同時に封じられた場合のみ
  // waitA: [T-2, T-1] → T  (両面/辺張)
  const waitA = n >= 3 && v(n - 2) < 4 && v(n - 1) < 4
  // waitB: [T+1, T+2] → T  (両面/辺張)
  const waitB = n <= 7 && v(n + 1) < 4 && v(n + 2) < 4
  // waitC: [T-1, T+1] → T  (嵌張)
  const waitC = n >= 2 && n <= 8 && v(n - 1) < 4 && v(n + 1) < 4

  return !waitA && !waitB && !waitC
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

// 跨ぎスジ: 捨て牌 N の周辺で危険になる牌の番号
const MATAGI_DANGER: Record<number, number[]> = {
  1: [2, 4],
  2: [1, 4],
  3: [1, 2, 4, 5],
  4: [2, 3, 5, 6],
  5: [3, 4, 6, 7],
  6: [4, 5, 7, 8],
  7: [5, 6, 8, 9],
  8: [6, 9],
  9: [7, 8],
}

// 間4軒: 同スートの2捨て牌が N と N+5 → N+1, N+4 が危険
const AIDA_YONKEN_PAIRS: Array<[number, number, number[]]> = [
  [1, 6, [2, 5]],
  [2, 7, [3, 6]],
  [3, 8, [4, 7]],
  [4, 9, [5, 8]],
]

function getAidaYonkenDangers(suit: Suit, discards: Tile[]): Set<number> {
  const nums = new Set(discards.filter(d => d.suit === suit).map(d => d.number))
  const result = new Set<number>()
  for (const [a, b, danger] of AIDA_YONKEN_PAIRS) {
    if (nums.has(a as Tile['number']) && nums.has(b as Tile['number'])) {
      danger.forEach(d => result.add(d))
    }
  }
  return result
}

function calcSafetyLabel(
  tile: Tile,
  opponent: OpponentData,
  visible: VisibleTileCount,
  postRiichiOtherSafe: Set<string> = new Set(),
): SafetyLabel {
  // 1. 現物（自分の捨て牌・鳴かれた牌、およびリーチ後に他者が捨てた牌も含む）
  const key = tileKey(tile)
  const allDiscarded = [...opponent.discards, ...opponent.calledDiscards]
  if (allDiscarded.some(d => tileKey(d) === key) || postRiichiOtherSafe.has(key)) return 'safe'

  const { suit, number: n } = tile

  // 2. ノーチャンス
  if (isNoChance(suit, n, visible)) return 'no-chance'

  // 3. 表スジ（リーチ宣言牌が 4/5/6 のとき、そのスジ牌は安全）
  const riichiTile = opponent.riichiDiscardIndex !== null
    ? opponent.discards[opponent.riichiDiscardIndex] ?? null
    : null
  if (suit !== 'z' && riichiTile?.suit === suit && [4, 5, 6].includes(riichiTile.number)) {
    if (getSujiNumbers(riichiTile.number).includes(n)) return 'omote-suji'
  }

  // 4. 中スジ / 片スジ（4/5/6 の外スジが捨て牌にある）
  if (suit !== 'z' && n >= 4 && n <= 6) {
    const outerPairs: Record<number, [number, number]> = { 4: [1, 7], 5: [2, 8], 6: [3, 9] }
    const [outer1, outer2] = outerPairs[n]
    const hasOuter1 = allDiscarded.some(d => d.suit === suit && d.number === outer1)
    const hasOuter2 = allDiscarded.some(d => d.suit === suit && d.number === outer2)
    if (hasOuter1 && hasOuter2) return 'naka-suji'
    if (hasOuter1 || hasOuter2) return 'kata-suji'
  }

  // 5. ワンチャンス
  if (isOneChance(suit, n, visible)) return 'one-chance'

  // 6–8. リーチ前捨て牌を使う危険度判定（riichiDiscardIndex が既知の場合のみ）
  if (suit !== 'z' && opponent.riichiDiscardIndex !== null) {
    const preRiichi = opponent.discards.slice(0, opponent.riichiDiscardIndex)

    // 6. 裏スジ（リーチ前捨て牌 D → D±3 が危険）
    for (const d of preRiichi) {
      if (d.suit === suit && getSujiNumbers(d.number).includes(n)) return 'ura-suji'
    }

    // 7. 間4軒（同スートの 2 捨て牌が 5 離れていると中間の牌が危険）—— 跨ぎスジより優先度高
    const aidaDangers = getAidaYonkenDangers(suit, preRiichi)
    if (aidaDangers.has(n)) return 'aida-yonken'

    // 8. 跨ぎスジ
    for (const d of preRiichi) {
      if (d.suit === suit && (MATAGI_DANGER[d.number] ?? []).includes(n)) return 'matagi-suji'
    }
  }

  // 9. 字牌
  if (suit === 'z') return 'honor-danger'

  // 10. その他
  return 'danger'
}

function labelToReason(label: SafetyLabel, positionLabel: string): string {
  const labelName: Record<SafetyLabel, string> = {
    'safe': '現物',
    'no-chance': 'ノーチャンス',
    'omote-suji': '表スジ',
    'naka-suji': '中スジ',
    'kata-suji': '片スジ',
    'one-chance': 'ワンチャンス',
    'ura-suji': '裏スジ',
    'matagi-suji': '跨ぎスジ',
    'aida-yonken': '間4軒',
    'honor-danger': '字牌危険',
    'danger': '危険牌',
  }
  return `${positionLabel}（リーチ）への${labelName[label]}`
}

// リーチ後に他の対戦相手が捨てた牌は現物（フリテン原則）
function getPostRiichiOtherDiscardKeys(riichiOpp: OpponentData, state: GameState): Set<string> {
  if (riichiOpp.riichiDiscardIndex === null) return new Set()
  // リーチ後に riichiOpp が何巡捨てたか = 他プレイヤーのポストリーチ巡数の近似値
  const postRiichiTurns = riichiOpp.discards.length - riichiOpp.riichiDiscardIndex - 1
  if (postRiichiTurns <= 0) return new Set()

  const keys = new Set<string>()
  for (const other of state.opponents) {
    if (other.id === riichiOpp.id) continue
    // 最後 postRiichiTurns 枚がリーチ後の捨て牌（近似）
    other.discards.slice(-postRiichiTurns).forEach(t => keys.add(tileKey(t)))
  }
  return keys
}

export function calcRiichiSafety(
  tile: Tile,
  state: GameState,
  visible: VisibleTileCount,
): RiichiSafetyResult[] {
  const riichiOpponents = state.opponents.filter(o => o.isRiichi)
  if (riichiOpponents.length === 0) return []

  return riichiOpponents.map(opp => {
    const postRiichiOtherSafe = getPostRiichiOtherDiscardKeys(opp, state)
    const label = calcSafetyLabel(tile, opp, visible, postRiichiOtherSafe)
    const posLabel = getPositionLabel(opp.id, state.settings.players)
    return {
      opponentId: opp.id,
      label,
      reason: labelToReason(label, posLabel),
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

export { worstLabel }
