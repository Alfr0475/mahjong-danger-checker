import { describe, it, expect } from 'vitest'
import { calcRiichiSafety } from '../src/logic/safety'
import { countVisibleTiles } from '../src/logic/tiles'
import type { GameState, OpponentData, Suit, Tile } from '../src/types'
import { DEFAULT_SETTINGS } from '../src/types'

const t = (suit: Suit, n: number): Tile => ({ suit, number: n as Tile['number'] })

const makeOpp = (id: 'A' | 'B' | 'C', overrides: Partial<OpponentData> = {}): OpponentData => ({
  id, discards: [], calledDiscards: [], melds: [], isRiichi: false, riichiDiscardIndex: null, nukedNorthCount: 0,
  ...overrides,
})

const makeState = (overrides: Partial<GameState> = {}): GameState => ({
  settings: DEFAULT_SETTINGS,
  myHand: [],
  myNukedNorth: 0,
  opponents: [makeOpp('A'), makeOpp('B'), makeOpp('C')],
  doraIndicators: [],
  ...overrides,
})

function calcSafety(tile: Tile, state: GameState) {
  return calcRiichiSafety(tile, state, countVisibleTiles(state))
}

// ──────────────────────────────────────────────────────
describe('calcRiichiSafety', () => {
  describe('リーチ相手なし', () => {
    it('空の配列を返す', () => {
      const state = makeState()
      expect(calcSafety(t('m', 5), state)).toEqual([])
    })
  })

  // ─────── 現物（safe）
  describe('現物チェック', () => {
    it('捨て牌にある牌は safe', () => {
      const state = makeState({
        opponents: [makeOpp('A', {
          isRiichi: true,
          riichiDiscardIndex: 1,
          discards: [t('m', 3), t('p', 5), t('m', 3)],
        })],
      })
      const result = calcSafety(t('m', 3), state)
      expect(result[0].label).toBe('safe')
    })

    it('リーチ宣言牌そのものも safe', () => {
      const state = makeState({
        opponents: [makeOpp('A', {
          isRiichi: true,
          riichiDiscardIndex: 0,
          discards: [t('m', 7)],
        })],
      })
      const result = calcSafety(t('m', 7), state)
      expect(result[0].label).toBe('safe')
    })
  })

  // ─────── ノーチャンス（no-chance）
  describe('ノーチャンスチェック', () => {
    function makeFourVisible5m() {
      // visible(5m) = 4: myHand x2 + opp B discards x2
      return makeState({
        myHand: [t('m', 5), t('m', 5)],
        opponents: [
          makeOpp('A', {
            isRiichi: true,
            riichiDiscardIndex: 0,
            discards: [t('p', 1)],
          }),
          makeOpp('B', { discards: [t('m', 5), t('m', 5)] }),
          makeOpp('C'),
        ],
      })
    }

    it('対象牌が4枚可視 → no-chance (直接)', () => {
      const state = makeFourVisible5m()
      expect(calcSafety(t('m', 5), state)[0].label).toBe('no-chance')
    })

    it('T+1 が4枚可視かつ T<=7 → no-chance (4m)', () => {
      const state = makeFourVisible5m()
      // visible(5m)=4, T=4, T+1=5, 4<=7
      expect(calcSafety(t('m', 4), state)[0].label).toBe('no-chance')
    })

    it('T-1 が4枚可視かつ T>=3 → no-chance (6m)', () => {
      const state = makeFourVisible5m()
      // visible(5m)=4, T=6, T-1=5, 6>=3
      expect(calcSafety(t('m', 6), state)[0].label).toBe('no-chance')
    })

    it('T+2 が4枚可視かつ T<=6 → no-chance (3m)', () => {
      const state = makeFourVisible5m()
      // visible(5m)=4, T=3, T+2=5, 3<=6
      expect(calcSafety(t('m', 3), state)[0].label).toBe('no-chance')
    })

    it('T-2 が4枚可視かつ T>=4 → no-chance (7m)', () => {
      const state = makeFourVisible5m()
      // visible(5m)=4, T=7, T-2=5, 7>=4
      expect(calcSafety(t('m', 7), state)[0].label).toBe('no-chance')
    })

    it('境界外の牌はノーチャンスにならない (2m)', () => {
      const state = makeFourVisible5m()
      // visible(5m)=4 だが T=2 は visible(4)、visible(3)、visible(6)、visible(7) の参照外
      const label = calcSafety(t('m', 2), state)[0].label
      expect(label).not.toBe('no-chance')
    })

    it('字牌は直接4枚可視でのみ no-chance', () => {
      const state = makeState({
        myHand: [t('z', 1), t('z', 1), t('z', 1), t('z', 1)],
        opponents: [makeOpp('A', {
          isRiichi: true,
          riichiDiscardIndex: 0,
          discards: [t('m', 5)],
        })],
      })
      expect(calcSafety(t('z', 1), state)[0].label).toBe('no-chance')
    })
  })

  // ─────── スジ（suji）
  describe('スジチェック', () => {
    function makeRiichiState4m() {
      return makeState({
        opponents: [makeOpp('A', {
          isRiichi: true,
          riichiDiscardIndex: 0,
          discards: [t('m', 4)],
        })],
      })
    }

    it('リーチ宣言牌(4m)のスジ牌 1m → suji', () => {
      expect(calcSafety(t('m', 1), makeRiichiState4m())[0].label).toBe('suji')
    })

    it('リーチ宣言牌(4m)のスジ牌 7m → suji', () => {
      expect(calcSafety(t('m', 7), makeRiichiState4m())[0].label).toBe('suji')
    })

    it('スジ番号でも異なるスートは suji にならない', () => {
      // riichiDiscardIndex=0 → discards[0]=4m のスジは 1m,7m のみ。1p は別スート
      const label = calcSafety(t('p', 1), makeRiichiState4m())[0].label
      expect(label).not.toBe('suji')
    })

    it('字牌にスジ判定は適用されない', () => {
      const label = calcSafety(t('z', 1), makeRiichiState4m())[0].label
      expect(label).not.toBe('suji')
    })

    it('スジペアに含まれない数牌は suji にならない (2m)', () => {
      // getSujiNumbers(4)=[1,7], 2 は含まれない
      const label = calcSafety(t('m', 2), makeRiichiState4m())[0].label
      expect(label).not.toBe('suji')
    })
  })

  // ─────── ワンチャンス（one-chance）
  describe('ワンチャンスチェック', () => {
    function makeThreeVisible5m() {
      // visible(5m) = 3: myHand x2 + opp B x1
      return makeState({
        myHand: [t('m', 5), t('m', 5)],
        opponents: [
          makeOpp('A', {
            isRiichi: true,
            riichiDiscardIndex: 0,
            discards: [t('p', 9)],
          }),
          makeOpp('B', { discards: [t('m', 5)] }),
          makeOpp('C'),
        ],
      })
    }

    it('T+1 が3枚可視かつ T<=7 → one-chance (4m)', () => {
      // visible(5m)=3, T=4, T+1=5, 4<=7
      expect(calcSafety(t('m', 4), makeThreeVisible5m())[0].label).toBe('one-chance')
    })

    it('T-1 が3枚可視かつ T>=3 → one-chance (6m)', () => {
      expect(calcSafety(t('m', 6), makeThreeVisible5m())[0].label).toBe('one-chance')
    })

    it('T+2 が3枚可視かつ T<=6 → one-chance (3m)', () => {
      expect(calcSafety(t('m', 3), makeThreeVisible5m())[0].label).toBe('one-chance')
    })

    it('T-2 が3枚可視かつ T>=4 → one-chance (7m)', () => {
      expect(calcSafety(t('m', 7), makeThreeVisible5m())[0].label).toBe('one-chance')
    })

    it('字牌はワンチャンス判定されない', () => {
      const label = calcSafety(t('z', 1), makeThreeVisible5m())[0].label
      expect(label).toBe('honor-danger')
    })
  })

  // ─────── 裏スジ（ura-suji）
  describe('裏スジチェック', () => {
    function makeUraSujiState() {
      // A がリーチ前に 4m を捨てていた → 1m と 7m が裏スジ
      // riichiDiscardIndex=1 → discards[0]=4m がリーチ前捨て牌
      return makeState({
        opponents: [makeOpp('A', {
          isRiichi: true,
          riichiDiscardIndex: 1,
          discards: [t('m', 4), t('p', 8)], // 4m がリーチ前、8p がリーチ宣言牌
        })],
      })
    }

    it('リーチ前に捨てた 4m のスジ 1m → ura-suji', () => {
      expect(calcSafety(t('m', 1), makeUraSujiState())[0].label).toBe('ura-suji')
    })

    it('リーチ前に捨てた 4m のスジ 7m → ura-suji', () => {
      expect(calcSafety(t('m', 7), makeUraSujiState())[0].label).toBe('ura-suji')
    })

    it('リーチ宣言牌(8p)のスジ 5p は通常スジ（裏スジより優先）', () => {
      // getSujiNumbers(8)=[5] → 5p がスジ
      expect(calcSafety(t('p', 5), makeUraSujiState())[0].label).toBe('suji')
    })

    it('riichiDiscardIndex が null → 裏スジ判定しない', () => {
      const state = makeState({
        opponents: [makeOpp('A', {
          isRiichi: true,
          riichiDiscardIndex: null,
          discards: [t('m', 4), t('p', 8)],
        })],
      })
      const label = calcSafety(t('m', 1), state)[0].label
      expect(label).not.toBe('ura-suji')
    })

    it('リーチ前捨て牌がない（riichiDiscardIndex=0）→ 裏スジなし', () => {
      const state = makeState({
        opponents: [makeOpp('A', {
          isRiichi: true,
          riichiDiscardIndex: 0,
          discards: [t('m', 4)],
        })],
      })
      // discards.slice(0, 0) = [] → no pre-riichi discards
      const label = calcSafety(t('m', 1), state)[0].label
      expect(label).not.toBe('ura-suji')
    })

    it('字牌には裏スジ判定しない', () => {
      const label = calcSafety(t('z', 1), makeUraSujiState())[0].label
      expect(label).not.toBe('ura-suji')
    })
  })

  // ─────── 字牌危険（honor-danger）
  describe('字牌危険チェック', () => {
    it('捨て牌になく可視3枚未満の字牌 → honor-danger', () => {
      const state = makeState({
        opponents: [makeOpp('A', {
          isRiichi: true,
          riichiDiscardIndex: 0,
          discards: [t('m', 5)],
        })],
      })
      expect(calcSafety(t('z', 7), state)[0].label).toBe('honor-danger')
      expect(calcSafety(t('z', 1), state)[0].label).toBe('honor-danger')
    })
  })

  // ─────── 危険牌（danger）
  describe('危険牌チェック', () => {
    it('いずれの条件にも該当しない数牌 → danger', () => {
      const state = makeState({
        opponents: [makeOpp('A', {
          isRiichi: true,
          riichiDiscardIndex: 0,
          discards: [t('m', 1)],
        })],
      })
      // 5m: not genbutsu, v(5m)=0 → not no-chance, getSujiNumbers(1)=[4] 5∉[4] → not suji,
      // v(4m)=v(6m)=v(3m)=v(7m)=0 → not one-chance, suit='m' → danger
      expect(calcSafety(t('m', 5), state)[0].label).toBe('danger')
    })
  })

  // ─────── 複数リーチ相手
  describe('複数リーチ相手', () => {
    it('各相手ごとに結果を返す', () => {
      const state = makeState({
        opponents: [
          makeOpp('A', {
            isRiichi: true,
            riichiDiscardIndex: 0,
            discards: [t('m', 5)],
          }),
          makeOpp('B', {
            isRiichi: true,
            riichiDiscardIndex: 0,
            discards: [t('p', 5)],
          }),
          makeOpp('C'),
        ],
      })
      const result = calcSafety(t('m', 1), state)
      expect(result).toHaveLength(2)
      expect(result.map(r => r.opponentId)).toEqual(['A', 'B'])
    })

    it('一方は現物・他方は危険牌でも別々に評価', () => {
      const state = makeState({
        opponents: [
          makeOpp('A', {
            isRiichi: true,
            riichiDiscardIndex: 0,
            discards: [t('m', 1)], // 1m は A の現物
          }),
          makeOpp('B', {
            isRiichi: true,
            riichiDiscardIndex: 0,
            discards: [t('p', 9)], // 1m は B の捨て牌にない
          }),
        ],
      })
      const result = calcSafety(t('m', 1), state)
      expect(result.find(r => r.opponentId === 'A')?.label).toBe('safe')
      expect(result.find(r => r.opponentId === 'B')?.label).toBe('danger')
    })
  })
})
