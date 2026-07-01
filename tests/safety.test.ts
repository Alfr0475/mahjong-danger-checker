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
    function makeFourVisible8p() {
      // visible(8p) = 4: myHand x2 + opp B discards x2
      // A declares riichi on 3rd discard (index=2) so B's 2 discards are pre-riichi
      // (cutoff = 2+1=3, B.discards.slice(3) = [])
      return makeState({
        myHand: [t('p', 8), t('p', 8)],
        opponents: [
          makeOpp('A', {
            isRiichi: true,
            riichiDiscardIndex: 2,
            discards: [t('m', 1), t('m', 2), t('m', 3)],
          }),
          makeOpp('B', { discards: [t('p', 8), t('p', 8)] }),
          makeOpp('C'),
        ],
      })
    }

    it('対象牌が4枚可視 → no-chance (直接)', () => {
      const state = makeFourVisible8p()
      expect(calcSafety(t('p', 8), state)[0].label).toBe('no-chance')
    })

    it('8pが4枚可視 → 9pはシュンツ待ちが [7p,8p] のみで封鎖 → no-chance', () => {
      const state = makeFourVisible8p()
      expect(calcSafety(t('p', 9), state)[0].label).toBe('no-chance')
    })

    it('8pが4枚可視でも 7pは [5p,6p] 両面待ちが残る → no-chance にならない', () => {
      const state = makeFourVisible8p()
      expect(calcSafety(t('p', 7), state)[0].label).not.toBe('no-chance')
    })

    it('8pが4枚可視でも 6pは [4p,5p] 両面待ちが残る → no-chance にならない', () => {
      const state = makeFourVisible8p()
      expect(calcSafety(t('p', 6), state)[0].label).not.toBe('no-chance')
    })

    it('右端1枚: 2mが4枚可視 → 1mは [2m,3m] 待ちのみで封鎖 → no-chance', () => {
      const state = makeState({
        myHand: [t('m', 2), t('m', 2)],
        opponents: [
          makeOpp('A', {
            isRiichi: true,
            riichiDiscardIndex: 0,
            discards: [t('p', 1)],
          }),
          makeOpp('B', { discards: [t('m', 2), t('m', 2)] }),
        ],
      })
      expect(calcSafety(t('m', 1), state)[0].label).toBe('no-chance')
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

  // ─────── 表スジ（omote-suji）
  describe('表スジチェック', () => {
    function makeRiichiState4m() {
      return makeState({
        opponents: [makeOpp('A', {
          isRiichi: true,
          riichiDiscardIndex: 0,
          discards: [t('m', 4)],
        })],
      })
    }

    it('リーチ宣言牌(4m)のスジ牌 1m → omote-suji', () => {
      expect(calcSafety(t('m', 1), makeRiichiState4m())[0].label).toBe('omote-suji')
    })

    it('リーチ宣言牌(4m)のスジ牌 7m → omote-suji', () => {
      expect(calcSafety(t('m', 7), makeRiichiState4m())[0].label).toBe('omote-suji')
    })

    it('リーチ宣言牌(5m)のスジ牌 2m → omote-suji', () => {
      const state = makeState({
        opponents: [makeOpp('A', {
          isRiichi: true,
          riichiDiscardIndex: 0,
          discards: [t('m', 5)],
        })],
      })
      expect(calcSafety(t('m', 2), state)[0].label).toBe('omote-suji')
    })

    it('リーチ宣言牌(6m)のスジ牌 9m → omote-suji', () => {
      const state = makeState({
        opponents: [makeOpp('A', {
          isRiichi: true,
          riichiDiscardIndex: 0,
          discards: [t('m', 6)],
        })],
      })
      expect(calcSafety(t('m', 9), state)[0].label).toBe('omote-suji')
    })

    it('リーチ宣言牌が 1m（4/5/6 以外）→ omote-suji にならない', () => {
      const state = makeState({
        opponents: [makeOpp('A', {
          isRiichi: true,
          riichiDiscardIndex: 0,
          discards: [t('m', 1)],
        })],
      })
      // getSujiNumbers(1) = [4], 4m が安全になるが omote-suji ではなく naka/kata-suji に分類
      expect(calcSafety(t('m', 4), state)[0].label).not.toBe('omote-suji')
    })

    it('スジ番号でも異なるスートは omote-suji にならない', () => {
      const label = calcSafety(t('p', 1), makeRiichiState4m())[0].label
      expect(label).not.toBe('omote-suji')
    })

    it('字牌にスジ判定は適用されない', () => {
      const label = calcSafety(t('z', 1), makeRiichiState4m())[0].label
      expect(label).not.toBe('omote-suji')
    })
  })

  // ─────── 中スジ（naka-suji）
  describe('中スジチェック', () => {
    it('1m と 7m が両方捨て牌にある → 4m は naka-suji', () => {
      const state = makeState({
        opponents: [makeOpp('A', {
          isRiichi: true,
          riichiDiscardIndex: 2,
          discards: [t('m', 1), t('m', 7), t('p', 9)],
        })],
      })
      expect(calcSafety(t('m', 4), state)[0].label).toBe('naka-suji')
    })

    it('2m と 8m が両方捨て牌にある → 5m は naka-suji', () => {
      const state = makeState({
        opponents: [makeOpp('A', {
          isRiichi: true,
          riichiDiscardIndex: 2,
          discards: [t('m', 2), t('m', 8), t('p', 9)],
        })],
      })
      expect(calcSafety(t('m', 5), state)[0].label).toBe('naka-suji')
    })

    it('3m と 9m が両方捨て牌にある → 6m は naka-suji', () => {
      const state = makeState({
        opponents: [makeOpp('A', {
          isRiichi: true,
          riichiDiscardIndex: 2,
          discards: [t('m', 3), t('m', 9), t('p', 9)],
        })],
      })
      expect(calcSafety(t('m', 6), state)[0].label).toBe('naka-suji')
    })

    it('リーチ宣言牌が外スジ片方（1m）→ もう片方(7m)がなければ kata-suji', () => {
      const state = makeState({
        opponents: [makeOpp('A', {
          isRiichi: true,
          riichiDiscardIndex: 0,
          discards: [t('m', 1)],
        })],
      })
      // 1m は discards にある（リーチ宣言牌）、7m はない → 片スジ
      expect(calcSafety(t('m', 4), state)[0].label).toBe('kata-suji')
    })
  })

  // ─────── 片スジ（kata-suji）
  describe('片スジチェック', () => {
    it('1m のみ捨て牌にある → 4m は kata-suji', () => {
      const state = makeState({
        opponents: [makeOpp('A', {
          isRiichi: true,
          riichiDiscardIndex: 1,
          discards: [t('m', 1), t('p', 9)],
        })],
      })
      expect(calcSafety(t('m', 4), state)[0].label).toBe('kata-suji')
    })

    it('7m のみ捨て牌にある → 4m は kata-suji', () => {
      const state = makeState({
        opponents: [makeOpp('A', {
          isRiichi: true,
          riichiDiscardIndex: 1,
          discards: [t('m', 7), t('p', 9)],
        })],
      })
      expect(calcSafety(t('m', 4), state)[0].label).toBe('kata-suji')
    })

    it('外スジがどちらもない → kata-suji にならない', () => {
      const state = makeState({
        opponents: [makeOpp('A', {
          isRiichi: true,
          riichiDiscardIndex: 0,
          discards: [t('p', 9)],
        })],
      })
      expect(calcSafety(t('m', 4), state)[0].label).not.toBe('kata-suji')
    })
  })

  // ─────── ワンチャンス（one-chance）
  describe('ワンチャンスチェック', () => {
    function makeThreeVisible5m() {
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
      return makeState({
        opponents: [makeOpp('A', {
          isRiichi: true,
          riichiDiscardIndex: 1,
          discards: [t('m', 4), t('p', 8)],
        })],
      })
    }

    it('リーチ前に捨てた 4m のスジ 1m → ura-suji', () => {
      expect(calcSafety(t('m', 1), makeUraSujiState())[0].label).toBe('ura-suji')
    })

    it('リーチ前に捨てた 4m のスジ 7m → ura-suji', () => {
      expect(calcSafety(t('m', 7), makeUraSujiState())[0].label).toBe('ura-suji')
    })

    it('リーチ宣言牌(8p)のスジ 5p は表スジではなく後段判定', () => {
      // 8p は {4,5,6} に含まれないため omote-suji にならない
      // 5p: outer pair {2,8} → 8p がリーチ宣言牌として discards にある → kata-suji
      expect(calcSafety(t('p', 5), makeUraSujiState())[0].label).toBe('kata-suji')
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
      const label = calcSafety(t('m', 1), state)[0].label
      expect(label).not.toBe('ura-suji')
    })

    it('字牌には裏スジ判定しない', () => {
      const label = calcSafety(t('z', 1), makeUraSujiState())[0].label
      expect(label).not.toBe('ura-suji')
    })
  })

  // ─────── 跨ぎスジ（matagi-suji）
  describe('跨ぎスジチェック', () => {
    it('リーチ前に 3m を捨てている → 1m は matagi-suji', () => {
      const state = makeState({
        opponents: [makeOpp('A', {
          isRiichi: true,
          riichiDiscardIndex: 1,
          discards: [t('m', 3), t('p', 9)],
        })],
      })
      // MATAGI_DANGER[3] = [1, 2, 4, 5]
      expect(calcSafety(t('m', 1), state)[0].label).toBe('matagi-suji')
    })

    it('リーチ前に 5m を捨てている → 7m は matagi-suji', () => {
      const state = makeState({
        opponents: [makeOpp('A', {
          isRiichi: true,
          riichiDiscardIndex: 1,
          discards: [t('m', 5), t('p', 9)],
        })],
      })
      // MATAGI_DANGER[5] = [3, 4, 6, 7]
      expect(calcSafety(t('m', 7), state)[0].label).toBe('matagi-suji')
    })

    it('riichiDiscardIndex が null → 跨ぎスジ判定しない', () => {
      const state = makeState({
        opponents: [makeOpp('A', {
          isRiichi: true,
          riichiDiscardIndex: null,
          discards: [t('m', 3), t('p', 9)],
        })],
      })
      expect(calcSafety(t('m', 1), state)[0].label).not.toBe('matagi-suji')
    })

    it('3m リーチ前捨て → 6m は kata-suji（中スジ外スジ判定が裏スジより先）', () => {
      const state = makeState({
        opponents: [makeOpp('A', {
          isRiichi: true,
          riichiDiscardIndex: 1,
          discards: [t('m', 3), t('p', 9)],
        })],
      })
      // 6m outer pair {3,9}: 3m が捨て牌にある → kata-suji (safe 方向) が先に判定される
      // getSujiNumbers(3)=[6] → 裏スジにもなるが kata-suji の方がスコアが低い（安全側）
      expect(calcSafety(t('m', 6), state)[0].label).toBe('kata-suji')
    })
  })

  // ─────── 間4軒（aida-yonken）
  describe('間4軒チェック', () => {
    it('リーチ前に 1m と 6m を捨てている → 2m と 5m は aida-yonken', () => {
      const state = makeState({
        opponents: [makeOpp('A', {
          isRiichi: true,
          riichiDiscardIndex: 2,
          discards: [t('m', 1), t('m', 6), t('p', 9)],
        })],
      })
      expect(calcSafety(t('m', 2), state)[0].label).toBe('aida-yonken')
      expect(calcSafety(t('m', 5), state)[0].label).toBe('aida-yonken')
    })

    it('リーチ前に 3m と 8m を捨てている → 4m と 7m は aida-yonken', () => {
      const state = makeState({
        opponents: [makeOpp('A', {
          isRiichi: true,
          riichiDiscardIndex: 2,
          discards: [t('m', 3), t('m', 8), t('p', 9)],
        })],
      })
      expect(calcSafety(t('m', 4), state)[0].label).toBe('aida-yonken')
      expect(calcSafety(t('m', 7), state)[0].label).toBe('aida-yonken')
    })

    it('riichiDiscardIndex が null → 間4軒判定しない', () => {
      const state = makeState({
        opponents: [makeOpp('A', {
          isRiichi: true,
          riichiDiscardIndex: null,
          discards: [t('m', 1), t('m', 6)],
        })],
      })
      expect(calcSafety(t('m', 2), state)[0].label).not.toBe('aida-yonken')
    })

    it('片方しかない → aida-yonken にならない', () => {
      const state = makeState({
        opponents: [makeOpp('A', {
          isRiichi: true,
          riichiDiscardIndex: 1,
          discards: [t('m', 1), t('p', 9)],
        })],
      })
      expect(calcSafety(t('m', 2), state)[0].label).not.toBe('aida-yonken')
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
      // 5m: not genbutsu, v(5m)=0 → not no-chance,
      // riichiTile=1m not in {4,5,6} → not omote-suji
      // 5m outer pair {2,8}: neither in discards → not naka/kata-suji
      // v=0 → not one-chance
      // preRiichi=[] → not ura/matagi/aida
      expect(calcSafety(t('m', 5), state)[0].label).toBe('danger')
    })
  })

  // ─────── リーチ後に他者が捨てた牌は現物
  describe('リーチ後の他者捨て牌（現物）', () => {
    it('リーチ後に対戦相手Bが捨てた牌 → Aのリーチへの現物', () => {
      // A: riichiDiscardIndex=0 (1巡目でリーチ), discards=[3p, 5m]
      //   → post-riichi discards count = 2-0-1 = 1
      //   → B の最後 1 枚が現物
      const state = makeState({
        opponents: [
          makeOpp('A', {
            isRiichi: true,
            riichiDiscardIndex: 0,
            discards: [t('p', 3), t('m', 5)], // リーチ後に1枚捨てた
          }),
          makeOpp('B', {
            discards: [t('m', 4), t('s', 7)], // 最後の s7 がリーチ後の捨て牌
          }),
          makeOpp('C'),
        ],
      })
      expect(calcSafety(t('s', 7), state)[0].label).toBe('safe')
    })

    it('リーチ前に他者が捨てた牌は現物にならない（近似）', () => {
      // A: riichiDiscardIndex=3 (4巡目でリーチ), discards=[..., 3p]
      //   → post-riichi = 0 → Bの捨て牌は対象外
      const state = makeState({
        opponents: [
          makeOpp('A', {
            isRiichi: true,
            riichiDiscardIndex: 2,
            discards: [t('m', 1), t('m', 2), t('p', 3)], // リーチ後の捨て牌なし
          }),
          makeOpp('B', {
            discards: [t('s', 6)],
          }),
          makeOpp('C'),
        ],
      })
      // post-riichi count = 3-2-1 = 0 → no other safe tiles
      expect(calcSafety(t('s', 6), state)[0].label).not.toBe('safe')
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
            discards: [t('m', 1)],
          }),
          makeOpp('B', {
            isRiichi: true,
            riichiDiscardIndex: 0,
            discards: [t('p', 9)],
          }),
        ],
      })
      const result = calcSafety(t('m', 1), state)
      expect(result.find(r => r.opponentId === 'A')?.label).toBe('safe')
      expect(result.find(r => r.opponentId === 'B')?.label).toBe('danger')
    })
  })
})
