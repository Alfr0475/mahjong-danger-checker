import type { GameSettings, GameState, HandEstimationResult, Meld, OpponentData, PossibleHand, Suit, Tile } from '../types'
import { tileKey, countVisibleTiles, getVisible } from './tiles'

function isPon(meld: Meld): boolean {
  return meld.type === 'pon' || meld.type === 'kan' || meld.type === 'added-kan' || meld.type === 'closed-kan'
}

function isChi(meld: Meld): boolean {
  return meld.type === 'chi'
}

function isHonorTile(tile: Tile): boolean {
  return tile.suit === 'z'
}

function isTerminal(tile: Tile): boolean {
  return tile.suit !== 'z' && (tile.number === 1 || tile.number === 9)
}

function isYaochuTile(tile: Tile): boolean {
  return isHonorTile(tile) || isTerminal(tile)
}

// 染め手（混一色・清一色）
function checkChinitsu(opp: OpponentData): PossibleHand | null {
  if (opp.melds.length === 0 && opp.discards.length < 3) return null

  // 多く捨てられている色を特定
  const suitCounts = { m: 0, p: 0, s: 0 }
  for (const d of opp.discards) {
    if (d.suit !== 'z') suitCounts[d.suit as 'm' | 'p' | 's']++
  }

  // 副露の色を確認
  const meldSuits = new Set<Suit>()
  for (const meld of opp.melds) {
    for (const t of meld.tiles) {
      if (t.suit !== 'z') meldSuits.add(t.suit)
    }
  }

  // 否定: 副露に複数の色の数牌
  if (meldSuits.size >= 2) return null

  // 染め手の色候補を特定
  let targetSuit: Suit | null = null

  if (meldSuits.size === 1) {
    targetSuit = [...meldSuits][0]
  } else {
    // 捨て牌の大半が特定の1色+字牌
    const nonZeroSuits = Object.entries(suitCounts).filter(([, c]) => c > 0)
    if (nonZeroSuits.length === 1) {
      // 一色しか捨てていない（その色を染めている可能性）
      // 実際には"染めている色を捨てていない"方が染め手の傾向なので逆を見る
    }
    // 捨て牌で少ない色が染め色の候補
    const totalDiscards = opp.discards.length
    if (totalDiscards < 3) return null

    const suits: Array<'m' | 'p' | 's'> = ['m', 'p', 's']
    const dominantDiscardSuit = suits.find(s => {
      const otherSuits = suits.filter(x => x !== s)
      return otherSuits.every(other => suitCounts[other] >= 2)
    })
    if (!dominantDiscardSuit) return null
    // 染め色は多く捨てられていない色
    const leastDiscarded = suits.reduce((a, b) => suitCounts[a] <= suitCounts[b] ? a : b)
    if (suitCounts[leastDiscarded] > 2) return null
    targetSuit = leastDiscarded
  }

  if (!targetSuit) return null

  const hasHonorMeld = opp.melds.some(m => m.tiles.some(t => t.suit === 'z'))
  const isJunk = opp.melds.every(m => m.tiles.every(t => t.suit === targetSuit || t.suit === 'z'))

  const suitName: Record<string, string> = { m: '萬子', p: '筒子', s: '索子' }
  const name = suitName[targetSuit] ?? ''

  if (hasHonorMeld) {
    return { name: `染め手（混一色）`, dangerNote: `${name}と字牌が危険` }
  }
  if (isJunk && opp.melds.length > 0) {
    return { name: `染め手（清一色候補）`, dangerNote: `${name}全般が危険` }
  }
  return { name: `染め手（混一色/清一色）`, dangerNote: `${name}と字牌が危険` }
}

// 役牌
function checkYakuhai(opp: OpponentData): PossibleHand[] {
  const results: PossibleHand[] = []
  const honorNames: Record<number, string> = {
    1: '東', 2: '南', 3: '西', 4: '北', 5: '白', 6: '発', 7: '中',
  }
  for (const meld of opp.melds) {
    if (!isPon(meld)) continue
    const t = meld.tiles[0]
    if (t.suit !== 'z') continue
    results.push({
      name: `役牌（${honorNames[t.number]}）`,
      dangerNote: 'タンキ・シャンポン待ちで各牌が危険',
    })
  }
  return results
}

// 大三元・小三元
function checkDaisangen(opp: OpponentData, state: GameState): PossibleHand | null {
  const dragonNums = [5, 6, 7]
  const ponedDragons = dragonNums.filter(n =>
    opp.melds.some(m => isPon(m) && m.tiles[0].suit === 'z' && m.tiles[0].number === n)
  )
  if (ponedDragons.length < 2) return null

  const remaining = dragonNums.filter(n => !ponedDragons.includes(n))
  if (remaining.length === 0) {
    return { name: '大三元', dangerNote: '待ちは不明（タンキ）' }
  }

  const visible = countVisibleTiles(state)
  const r = remaining[0]
  if (getVisible('z', r, visible) >= 2) return null

  const dragonNames: Record<number, string> = { 5: '白', 6: '発', 7: '中' }
  return {
    name: '大三元/小三元',
    dangerNote: `残りの${dragonNames[r]}が危険（シャンポン待ちの可能性）`,
  }
}

// タンヤオ（喰いタン）
function checkTanyao(opp: OpponentData, settings: GameSettings): PossibleHand | null {
  if (!settings.allowKuitan) return null
  if (opp.melds.length === 0) return null
  if (opp.melds.some(m => m.tiles.some(t => isYaochuTile(t)))) return null

  const hasChuhanMeld = opp.melds.some(m =>
    (m.type === 'chi' || m.type === 'pon') &&
    m.tiles.every(t => t.suit !== 'z' && t.number >= 2 && t.number <= 8)
  )
  if (!hasChuhanMeld) return null

  const yaochuDiscards = opp.discards.filter(isYaochuTile).length
  if (opp.discards.length > 0 && yaochuDiscards / opp.discards.length < 0.3) return null

  return { name: 'タンヤオ（喰いタン）', dangerNote: '2〜8の数牌全般が危険' }
}

// トイトイ
function checkToitoi(opp: OpponentData): PossibleHand | null {
  if (opp.melds.length < 2) return null
  if (opp.melds.some(m => isChi(m))) return null
  if (!opp.melds.every(m => isPon(m))) return null

  return { name: 'トイトイ', dangerNote: 'シャンポン待ちで各牌が危険' }
}

// チャンタ / ジュンチャンタ
function checkChanta(opp: OpponentData, state: GameState): PossibleHand | null {
  if (opp.melds.length === 0) return null

  const allMeldsContainYaochu = opp.melds.every(m => m.tiles.some(t => isYaochuTile(t)))
  if (!allMeldsContainYaochu) return null

  const hasHonorMeld = opp.melds.some(m => m.tiles.some(t => t.suit === 'z'))
  const visible = countVisibleTiles(state)

  const confirmedMelds = opp.melds.length
  const remaining = 4 - confirmedMelds

  if (hasHonorMeld) {
    // チャンタ候補
    // 残りブロック充足チェック（簡易版）
    if (remaining <= 0) return null
    return { name: 'チャンタ', dangerNote: '么九牌・字牌全般が危険' }
  } else {
    // ジュンチャンタ候補
    const terminalSuits: Array<'m' | 'p' | 's'> = ['m', 'p', 's']
    const terminalNums = [1, 9]
    const validKotsuCount = terminalSuits.flatMap(s => terminalNums.map(n => ({ s, n }))).filter(
      ({ s, n }) => getVisible(s as Suit, n, visible) <= 1
    ).length

    if (validKotsuCount < remaining) return null
    return { name: 'ジュンチャン', dangerNote: '数牌の1・9が危険' }
  }
}

// 三色同刻
function checkSanshokudokou(opp: OpponentData, state: GameState): PossibleHand | null {
  const ponMelds = opp.melds.filter(m => isPon(m) && m.tiles[0].suit !== 'z')
  if (ponMelds.length === 0) return null

  const visible = countVisibleTiles(state)
  const suits: Array<'m' | 'p' | 's'> = ['m', 'p', 's']

  for (const meld of ponMelds) {
    const n = meld.tiles[0].number
    const pondedSuits = ponMelds.filter(m => m.tiles[0].number === n).map(m => m.tiles[0].suit)
    if (pondedSuits.length < 2) continue

    const missingSuits = suits.filter(s => !pondedSuits.includes(s))
    const canDeny = missingSuits.some(s => getVisible(s as Suit, n, visible) >= 2)
    if (canDeny) continue

    return { name: '三色同刻', dangerNote: `同じ数字の残りの色の牌が危険` }
  }
  return null
}

// 三色同順
function checkSanshokudoujun(opp: OpponentData, state: GameState): PossibleHand | null {
  const chiMelds = opp.melds.filter(m => isChi(m))
  if (chiMelds.length === 0) return null

  const visible = countVisibleTiles(state)
  const suits: Array<'m' | 'p' | 's'> = ['m', 'p', 's']

  for (const meld of chiMelds) {
    const nums = meld.tiles.map(t => t.number).sort((a, b) => a - b)
    const startNum = nums[0]
    const chiSuit = meld.tiles[0].suit
    if (chiSuit === 'z') continue

    const matchingSuits = chiMelds
      .filter(m => {
        const mn = m.tiles.map(t => t.number).sort((a, b) => a - b)
        return mn[0] === startNum && m.tiles[0].suit !== chiSuit
      })
      .map(m => m.tiles[0].suit)

    const allSuits = [chiSuit, ...matchingSuits]
    if (allSuits.length < 2) continue

    const missingSuits = suits.filter(s => !allSuits.includes(s))
    const canDeny = missingSuits.some(s => {
      return [startNum, startNum + 1, startNum + 2].some(n => getVisible(s as Suit, n, visible) >= 4)
    })
    if (canDeny) continue

    return { name: '三色同順', dangerNote: `同じ数字グループの残りの色の牌が危険` }
  }
  return null
}

// 混老頭
function checkHonroutou(opp: OpponentData, state: GameState): PossibleHand | null {
  if (opp.melds.length === 0) return null
  if (!opp.melds.every(m => isPon(m) && m.tiles.every(t => isYaochuTile(t)))) return null
  if (!opp.melds.some(m => m.tiles[0].suit === 'z')) return null

  const visible = countVisibleTiles(state)
  const validSet = [
    { suit: 'm', number: 1 }, { suit: 'm', number: 9 },
    { suit: 'p', number: 1 }, { suit: 'p', number: 9 },
    { suit: 's', number: 1 }, { suit: 's', number: 9 },
    { suit: 'z', number: 1 }, { suit: 'z', number: 2 }, { suit: 'z', number: 3 },
    { suit: 'z', number: 4 }, { suit: 'z', number: 5 }, { suit: 'z', number: 6 },
    { suit: 'z', number: 7 },
  ] as Tile[]

  const remaining = 4 - opp.melds.length
  const validKotsu = validSet.filter(t => getVisible(t.suit, t.number, visible) <= 1).length
  const validHead = validSet.filter(t => getVisible(t.suit, t.number, visible) <= 2).length

  if (validKotsu < remaining || validHead === 0) return null
  return { name: '混老頭', dangerNote: '么九牌・字牌全般が危険' }
}

// 清老頭
function checkChinroutou(opp: OpponentData, state: GameState): PossibleHand | null {
  if (opp.melds.length === 0) return null
  if (!opp.melds.every(m => isPon(m) && m.tiles.every(t => isTerminal(t)))) return null
  if (opp.melds.some(m => m.tiles.some(t => t.suit === 'z'))) return null

  const visible = countVisibleTiles(state)
  const validSet = [
    { suit: 'm', number: 1 }, { suit: 'm', number: 9 },
    { suit: 'p', number: 1 }, { suit: 'p', number: 9 },
    { suit: 's', number: 1 }, { suit: 's', number: 9 },
  ] as Tile[]

  const remaining = 4 - opp.melds.length
  const validKotsu = validSet.filter(t => getVisible(t.suit, t.number, visible) <= 1).length
  const validHead = validSet.filter(t => getVisible(t.suit, t.number, visible) <= 2).length

  if (validKotsu < remaining || validHead === 0) return null
  return { name: '清老頭', dangerNote: '数牌の1・9が危険' }
}

// 一気通貫
function checkIkkitsuukan(opp: OpponentData, state: GameState): PossibleHand | null {
  const chiMelds = opp.melds.filter(m => isChi(m))
  if (chiMelds.length < 2) return null

  const visible = countVisibleTiles(state)
  const suits: Array<'m' | 'p' | 's'> = ['m', 'p', 's']

  for (const suit of suits) {
    const has123 = chiMelds.some(m =>
      m.tiles[0].suit === suit &&
      m.tiles.map(t => t.number).sort((a, b) => a - b).join('') === '123'
    )
    const has789 = chiMelds.some(m =>
      m.tiles[0].suit === suit &&
      m.tiles.map(t => t.number).sort((a, b) => a - b).join('') === '789'
    )

    if (!has123 || !has789) continue

    const canDeny = [4, 5, 6].some(n => getVisible(suit, n, visible) >= 4)
    if (canDeny) continue

    const suitNameMap: Record<string, string> = { m: '萬子', p: '筒子', s: '索子' }
    return { name: '一気通貫', dangerNote: `${suitNameMap[suit] ?? ''}の4・5・6が危険` }
  }
  return null
}

// 三槓子
function checkSankantsu(opp: OpponentData): PossibleHand | null {
  const kanMelds = opp.melds.filter(m =>
    m.type === 'kan' || m.type === 'added-kan' || m.type === 'closed-kan'
  )
  if (kanMelds.length < 2) return null
  return { name: '三槓子', dangerNote: '場に枚数が少ない牌が危険' }
}

// 緑一色
function checkRyuuiisou(opp: OpponentData, state: GameState): PossibleHand | null {
  if (opp.melds.length === 0) return null

  const greenTiles = new Set(['s2', 's3', 's4', 's6', 's8', 'z6'])
  if (!opp.melds.every(m => m.tiles.every(t => greenTiles.has(tileKey(t))))) return null

  const visible = countVisibleTiles(state)
  const validSet = [
    { suit: 's', number: 2 }, { suit: 's', number: 3 },
    { suit: 's', number: 4 }, { suit: 's', number: 6 },
    { suit: 's', number: 8 }, { suit: 'z', number: 6 },
  ] as Tile[]

  const remaining = 4 - opp.melds.length
  const has234 = [2, 3, 4].every(n => getVisible('s', n, visible) <= 3)
  const validKotsu = validSet.filter(t => getVisible(t.suit, t.number, visible) <= 1).length
  const validHead = validSet.filter(t => getVisible(t.suit, t.number, visible) <= 2).length

  const totalValid = (has234 ? 1 : 0) + validKotsu
  if (totalValid < remaining || validHead === 0) return null

  return { name: '緑一色', dangerNote: '索子の2・3・4・6・8と発が危険' }
}

// 小四喜
function checkShousushi(opp: OpponentData, state: GameState): PossibleHand | null {
  const windNums = [1, 2, 3, 4]
  const ponedWinds = windNums.filter(n =>
    opp.melds.some(m => isPon(m) && m.tiles[0].suit === 'z' && m.tiles[0].number === n)
  )
  if (ponedWinds.length < 3) return null
  if (ponedWinds.length === 4) return null // → 大四喜で処理

  const remaining = windNums.filter(n => !ponedWinds.includes(n))
  const visible = countVisibleTiles(state)
  if (getVisible('z', remaining[0], visible) >= 2) return null

  const windNames: Record<number, string> = { 1: '東', 2: '南', 3: '西', 4: '北' }
  return {
    name: '小四喜',
    dangerNote: `残りの${windNames[remaining[0]]}が危険（シャンポン待ちの可能性）`,
  }
}

// 大四喜
function checkDaisushi(opp: OpponentData): PossibleHand | null {
  const windNums = [1, 2, 3, 4]
  const ponedWinds = windNums.filter(n =>
    opp.melds.some(m => isPon(m) && m.tiles[0].suit === 'z' && m.tiles[0].number === n)
  )
  if (ponedWinds.length < 4) return null
  return { name: '大四喜', dangerNote: '待ちは不明（タンキ待ち）' }
}

// 字一色
function checkTsuuiisou(opp: OpponentData, state: GameState): PossibleHand | null {
  if (opp.melds.length === 0) return null
  if (!opp.melds.every(m => isPon(m) && m.tiles.every(t => t.suit === 'z'))) return null

  const visible = countVisibleTiles(state)
  const honorSet = [1, 2, 3, 4, 5, 6, 7].map(n => ({ suit: 'z' as Suit, number: n })) as Tile[]

  const remaining = 4 - opp.melds.length
  const validKotsu = honorSet.filter(t => getVisible('z', t.number, visible) <= 1).length
  const validHead = honorSet.filter(t => getVisible('z', t.number, visible) <= 2).length

  if (validKotsu < remaining || validHead === 0) return null
  return { name: '字一色', dangerNote: '全ての字牌が危険' }
}

// 国士無双
function checkKokushi(opp: OpponentData, state: GameState): PossibleHand | null {
  if (opp.melds.length > 0) return null

  const visible = countVisibleTiles(state)
  const yaochuTiles: Tile[] = [
    { suit: 'm', number: 1 }, { suit: 'm', number: 9 },
    { suit: 'p', number: 1 }, { suit: 'p', number: 9 },
    { suit: 's', number: 1 }, { suit: 's', number: 9 },
    { suit: 'z', number: 1 }, { suit: 'z', number: 2 }, { suit: 'z', number: 3 },
    { suit: 'z', number: 4 }, { suit: 'z', number: 5 }, { suit: 'z', number: 6 },
    { suit: 'z', number: 7 },
  ]

  const denied = yaochuTiles.some(t => getVisible(t.suit, t.number, visible) >= 4)
  if (denied) return null

  return { name: '国士無双', dangerNote: '么九牌13種すべてが危険' }
}

export function estimateHands(
  opp: OpponentData,
  settings: GameSettings,
  state: GameState,
): HandEstimationResult {
  if (opp.isRiichi) return { opponentId: opp.id, possibleHands: [] }

  const hands: PossibleHand[] = []

  const chinitsu = checkChinitsu(opp)
  if (chinitsu) hands.push(chinitsu)

  checkYakuhai(opp).forEach(h => hands.push(h))

  const daisangen = checkDaisangen(opp, state)
  if (daisangen) hands.push(daisangen)

  const tanyao = checkTanyao(opp, settings)
  if (tanyao) hands.push(tanyao)

  const toitoi = checkToitoi(opp)
  if (toitoi) hands.push(toitoi)

  const chanta = checkChanta(opp, state)
  if (chanta) hands.push(chanta)

  const sanshokudokou = checkSanshokudokou(opp, state)
  if (sanshokudokou) hands.push(sanshokudokou)

  const sanshokudoujun = checkSanshokudoujun(opp, state)
  if (sanshokudoujun) hands.push(sanshokudoujun)

  const honroutou = checkHonroutou(opp, state)
  if (honroutou) hands.push(honroutou)

  const chinroutou = checkChinroutou(opp, state)
  if (chinroutou) hands.push(chinroutou)

  const ikkitsuukan = checkIkkitsuukan(opp, state)
  if (ikkitsuukan) hands.push(ikkitsuukan)

  const sankantsu = checkSankantsu(opp)
  if (sankantsu) hands.push(sankantsu)

  const ryuuiisou = checkRyuuiisou(opp, state)
  if (ryuuiisou) hands.push(ryuuiisou)

  const shousushi = checkShousushi(opp, state)
  if (shousushi) hands.push(shousushi)

  const daisushi = checkDaisushi(opp)
  if (daisushi) hands.push(daisushi)

  const tsuuiisou = checkTsuuiisou(opp, state)
  if (tsuuiisou) hands.push(tsuuiisou)

  const kokushi = checkKokushi(opp, state)
  if (kokushi) hands.push(kokushi)

  return { opponentId: opp.id, possibleHands: hands }
}
