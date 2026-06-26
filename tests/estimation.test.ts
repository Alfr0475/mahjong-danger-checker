import { describe, it, expect } from 'vitest'
import { estimateHands } from '../src/logic/estimation'
import type { GameState, GameSettings, OpponentData, Suit, Tile } from '../src/types'
import { DEFAULT_SETTINGS } from '../src/types'

const t = (suit: Suit, n: number): Tile => ({ suit, number: n as Tile['number'] })

const pon = (suit: Suit, n: number) => ({
  type: 'pon' as const,
  tiles: [t(suit, n), t(suit, n), t(suit, n)],
})

const chi = (suit: Suit, n1: number, n2: number, n3: number) => ({
  type: 'chi' as const,
  tiles: [t(suit, n1), t(suit, n2), t(suit, n3)],
})

const kan = (suit: Suit, n: number) => ({
  type: 'kan' as const,
  tiles: [t(suit, n), t(suit, n), t(suit, n), t(suit, n)],
})

const makeOpp = (id: 'A' | 'B' | 'C', overrides: Partial<OpponentData> = {}): OpponentData => ({
  id, discards: [], calledDiscards: [], melds: [], isRiichi: false, riichiDiscardIndex: null, nukedNorthCount: 0,
  ...overrides,
})

const makeState = (opp: OpponentData, overrides: Partial<GameState> = {}): GameState => ({
  settings: DEFAULT_SETTINGS,
  myHand: [],
  myNukedNorth: 0,
  opponents: [opp, makeOpp('B'), makeOpp('C')],
  doraIndicators: [],
  ...overrides,
})

function estimate(opp: OpponentData, settings: GameSettings = DEFAULT_SETTINGS, stateOverrides: Partial<GameState> = {}) {
  const state = makeState(opp, stateOverrides)
  return estimateHands(opp, settings, state)
}

function hasHand(result: ReturnType<typeof estimate>, name: string) {
  return result.possibleHands.some(h => h.name === name)
}

// ──────────────────────────────────────────────────────
describe('estimateHands', () => {
  describe('リーチ中', () => {
    it('isRiichi=true → possibleHands が空', () => {
      const opp = makeOpp('A', {
        isRiichi: true,
        riichiDiscardIndex: 0,
        melds: [pon('z', 7)],
      })
      const result = estimate(opp)
      expect(result.possibleHands).toHaveLength(0)
    })
  })

  // ─────── 役牌
  describe('役牌', () => {
    it('中ポン → 役牌（中）検出', () => {
      const opp = makeOpp('A', { melds: [pon('z', 7)] })
      expect(hasHand(estimate(opp), '役牌（中）')).toBe(true)
    })

    it('白ポン → 役牌（白）検出', () => {
      const opp = makeOpp('A', { melds: [pon('z', 5)] })
      expect(hasHand(estimate(opp), '役牌（白）')).toBe(true)
    })

    it('チーは役牌判定しない', () => {
      const opp = makeOpp('A', { melds: [chi('m', 1, 2, 3)] })
      const result = estimate(opp)
      expect(result.possibleHands.some(h => h.name.startsWith('役牌'))).toBe(false)
    })
  })

  // ─────── タンヤオ（喰いタン）
  describe('タンヤオ（喰いタン）', () => {
    function tanyaoOpp() {
      return makeOpp('A', {
        melds: [chi('m', 3, 4, 5)],
        discards: [t('m', 1), t('p', 9)],
      })
    }

    it('喰いタン許可あり → タンヤオ検出', () => {
      const settings = { ...DEFAULT_SETTINGS, allowKuitan: true }
      expect(hasHand(estimate(tanyaoOpp(), settings), 'タンヤオ（喰いタン）')).toBe(true)
    })

    it('喰いタン禁止 → タンヤオ非検出', () => {
      const settings = { ...DEFAULT_SETTINGS, allowKuitan: false }
      expect(hasHand(estimate(tanyaoOpp(), settings), 'タンヤオ（喰いタン）')).toBe(false)
    })

    it('副露に么九牌が含まれる → タンヤオ否定', () => {
      const opp = makeOpp('A', {
        melds: [pon('m', 1)], // 1m は么九牌
        discards: [t('p', 9)],
      })
      const settings = { ...DEFAULT_SETTINGS, allowKuitan: true }
      expect(hasHand(estimate(opp, settings), 'タンヤオ（喰いタン）')).toBe(false)
    })
  })

  // ─────── トイトイ
  describe('トイトイ', () => {
    it('ポン×2 → トイトイ検出', () => {
      const opp = makeOpp('A', { melds: [pon('m', 1), pon('p', 9)] })
      expect(hasHand(estimate(opp), 'トイトイ')).toBe(true)
    })

    it('チーが混在 → トイトイ否定', () => {
      const opp = makeOpp('A', {
        melds: [pon('m', 1), chi('p', 2, 3, 4)],
      })
      expect(hasHand(estimate(opp), 'トイトイ')).toBe(false)
    })

    it('副露が1つのみ → トイトイ検出しない（2つ未満）', () => {
      const opp = makeOpp('A', { melds: [pon('m', 1)] })
      expect(hasHand(estimate(opp), 'トイトイ')).toBe(false)
    })
  })

  // ─────── 国士無双
  describe('国士無双', () => {
    it('副露なし・可視少 → 国士無双検出', () => {
      const opp = makeOpp('A', { melds: [], discards: [] })
      expect(hasHand(estimate(opp), '国士無双')).toBe(true)
    })

    it('副露あり → 国士無双否定', () => {
      const opp = makeOpp('A', { melds: [pon('z', 7)] })
      expect(hasHand(estimate(opp), '国士無双')).toBe(false)
    })

    it('么九牌が4枚可視 → 国士無双否定', () => {
      const opp = makeOpp('A', {
        melds: [],
        discards: [],
      })
      // 1m が4枚可視になるよう state に追加
      const stateWithFour1m: Partial<GameState> = {
        myHand: [t('m', 1), t('m', 1), t('m', 1), t('m', 1)],
      }
      const state = { ...makeState(opp), ...stateWithFour1m }
      const result = estimateHands(opp, DEFAULT_SETTINGS, state)
      expect(result.possibleHands.some(h => h.name === '国士無双')).toBe(false)
    })
  })

  // ─────── 大三元/小三元
  describe('大三元/小三元', () => {
    it('白ポン+発ポン → 大三元/小三元検出（中が可視0）', () => {
      const opp = makeOpp('A', {
        melds: [pon('z', 5), pon('z', 6)],
      })
      expect(hasHand(estimate(opp), '大三元/小三元')).toBe(true)
    })

    it('白ポン+発ポン+中ポン → 大三元', () => {
      const opp = makeOpp('A', {
        melds: [pon('z', 5), pon('z', 6), pon('z', 7)],
      })
      expect(hasHand(estimate(opp), '大三元')).toBe(true)
    })

    it('残りの三元牌が2枚以上可視 → 大三元/小三元否定', () => {
      const opp = makeOpp('A', {
        melds: [pon('z', 5), pon('z', 6)],
      })
      // 中(z7)が2枚可視 → 否定
      const state = {
        ...makeState(opp),
        myHand: [t('z', 7), t('z', 7)],
      }
      const result = estimateHands(opp, DEFAULT_SETTINGS, state)
      expect(result.possibleHands.some(h => h.name === '大三元/小三元')).toBe(false)
    })
  })

  // ─────── 三槓子
  describe('三槓子', () => {
    it('カン×2 → 三槓子検出', () => {
      const opp = makeOpp('A', {
        melds: [kan('m', 1), kan('p', 9)],
      })
      expect(hasHand(estimate(opp), '三槓子')).toBe(true)
    })

    it('カン×1 のみ → 三槓子非検出', () => {
      const opp = makeOpp('A', { melds: [kan('m', 1)] })
      expect(hasHand(estimate(opp), '三槓子')).toBe(false)
    })
  })

  // ─────── 三色同順
  describe('三色同順', () => {
    it('チー1つのみ（234m）→ 三色同順検出（1チーで早期検出）', () => {
      const opp = makeOpp('A', { melds: [chi('m', 2, 3, 4)] })
      expect(hasHand(estimate(opp), '三色同順')).toBe(true)
    })

    it('同始番チー×2（234m + 234p）→ 三色同順検出', () => {
      const opp = makeOpp('A', {
        melds: [chi('m', 2, 3, 4), chi('p', 2, 3, 4)],
      })
      expect(hasHand(estimate(opp), '三色同順')).toBe(true)
    })

    it('残りスートの必要牌が4枚可視 → 三色同順否定', () => {
      const opp = makeOpp('A', { melds: [chi('m', 2, 3, 4)] })
      // p・s 両方の 2 が 4 枚可視になるよう状態を作る
      const state2 = {
        ...makeState(opp),
        myHand: [t('s', 2), t('s', 2), t('s', 2), t('s', 2)],
        opponents: [opp, makeOpp('B', { discards: [t('p', 2), t('p', 2), t('p', 2), t('p', 2)] }), makeOpp('C')],
      }
      const result2 = estimateHands(opp, DEFAULT_SETTINGS, state2)
      expect(result2.possibleHands.some(h => h.name === '三色同順')).toBe(false)
    })

    it('チャンタ危険牌ノート: 1〜3・7〜9と字牌', () => {
      // 字牌ポン + 么九牌を含む順子 → チャンタ
      const opp = makeOpp('A', {
        melds: [pon('z', 1), chi('m', 1, 2, 3)],
      })
      const result = estimate(opp)
      const chanta = result.possibleHands.find(h => h.name === 'チャンタ')
      expect(chanta?.dangerNote).toBe('1〜3・7〜9と字牌が危険')
    })

    it('ジュンチャン危険牌ノート: 1〜3・7〜9', () => {
      const opp = makeOpp('A', {
        melds: [chi('m', 1, 2, 3), chi('p', 7, 8, 9)],
      })
      const result = estimate(opp)
      const junchan = result.possibleHands.find(h => h.name === 'ジュンチャン')
      expect(junchan?.dangerNote).toBe('1〜3・7〜9が危険')
    })
  })

  // ─────── 大四喜
  describe('大四喜', () => {
    it('風牌4種ポン → 大四喜検出', () => {
      const opp = makeOpp('A', {
        melds: [pon('z', 1), pon('z', 2), pon('z', 3), pon('z', 4)],
      })
      expect(hasHand(estimate(opp), '大四喜')).toBe(true)
    })

    it('風牌3種ポン → 大四喜非検出（小四喜）', () => {
      const opp = makeOpp('A', {
        melds: [pon('z', 1), pon('z', 2), pon('z', 3)],
      })
      expect(hasHand(estimate(opp), '大四喜')).toBe(false)
      expect(hasHand(estimate(opp), '小四喜')).toBe(true)
    })
  })

  // ─────── 一気通貫
  describe('一気通貫', () => {
    it('123+789 の同色チー → 一気通貫検出', () => {
      const opp = makeOpp('A', {
        melds: [chi('m', 1, 2, 3), chi('m', 7, 8, 9)],
      })
      expect(hasHand(estimate(opp), '一気通貫')).toBe(true)
    })

    it('123+789 が異色 → 一気通貫非検出', () => {
      const opp = makeOpp('A', {
        melds: [chi('m', 1, 2, 3), chi('p', 7, 8, 9)],
      })
      expect(hasHand(estimate(opp), '一気通貫')).toBe(false)
    })
  })
})
