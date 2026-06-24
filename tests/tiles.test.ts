import { describe, it, expect } from 'vitest'
import { countVisibleTiles, tileKey, tileName, getSujiNumbers } from '../src/logic/tiles'
import type { GameState, OpponentData, Suit, Tile } from '../src/types'
import { DEFAULT_SETTINGS } from '../src/types'

const t = (suit: Suit, n: number): Tile => ({ suit, number: n as Tile['number'] })

const emptyState: GameState = {
  settings: DEFAULT_SETTINGS,
  myHand: [],
  myNukedNorth: 0,
  opponents: [],
  doraIndicators: [],
}

const makeOpp = (overrides: Partial<OpponentData> = {}): OpponentData => ({
  id: 'A', discards: [], calledDiscards: [], melds: [], isRiichi: false, riichiDiscardIndex: null, nukedNorthCount: 0,
  ...overrides,
})

// ──────────────────────────────────────────────────────
describe('tileKey', () => {
  it('数牌のキーは suit+number 形式', () => {
    expect(tileKey(t('m', 1))).toBe('m1')
    expect(tileKey(t('p', 9))).toBe('p9')
    expect(tileKey(t('s', 5))).toBe('s5')
  })
  it('字牌のキーは z+number 形式', () => {
    expect(tileKey(t('z', 1))).toBe('z1')
    expect(tileKey(t('z', 7))).toBe('z7')
  })
})

// ──────────────────────────────────────────────────────
describe('tileName', () => {
  it('数牌は number+suit 形式で返す', () => {
    expect(tileName(t('m', 1))).toBe('1m')
    expect(tileName(t('p', 7))).toBe('7p')
    expect(tileName(t('s', 9))).toBe('9s')
  })
  it('字牌は漢字名を返す', () => {
    expect(tileName(t('z', 1))).toBe('東')
    expect(tileName(t('z', 2))).toBe('南')
    expect(tileName(t('z', 3))).toBe('西')
    expect(tileName(t('z', 4))).toBe('北')
    expect(tileName(t('z', 5))).toBe('白')
    expect(tileName(t('z', 6))).toBe('発')
    expect(tileName(t('z', 7))).toBe('中')
  })
})

// ──────────────────────────────────────────────────────
describe('getSujiNumbers', () => {
  it('各数字のスジ番号を正しく返す', () => {
    expect(getSujiNumbers(1)).toEqual([4])
    expect(getSujiNumbers(2)).toEqual([5])
    expect(getSujiNumbers(3)).toEqual([6])
    expect(getSujiNumbers(4).sort()).toEqual([1, 7].sort())
    expect(getSujiNumbers(5).sort()).toEqual([2, 8].sort())
    expect(getSujiNumbers(6).sort()).toEqual([3, 9].sort())
    expect(getSujiNumbers(7)).toEqual([4])
    expect(getSujiNumbers(8)).toEqual([5])
    expect(getSujiNumbers(9)).toEqual([6])
  })
})

// ──────────────────────────────────────────────────────
describe('countVisibleTiles', () => {
  it('空の状態で空のMapを返す', () => {
    expect(countVisibleTiles(emptyState).size).toBe(0)
  })

  it('自分の手牌をカウントする', () => {
    const state = { ...emptyState, myHand: [t('m', 1), t('m', 1), t('p', 5)] }
    const result = countVisibleTiles(state)
    expect(result.get('m1')).toBe(2)
    expect(result.get('p5')).toBe(1)
  })

  it('相手の捨て牌をカウントする', () => {
    const state = { ...emptyState, opponents: [makeOpp({ discards: [t('s', 3), t('s', 3)] })] }
    expect(countVisibleTiles(state).get('s3')).toBe(2)
  })

  it('副露牌をカウントする', () => {
    const meld = { type: 'pon' as const, tiles: [t('z', 7), t('z', 7), t('z', 7)] }
    const state = { ...emptyState, opponents: [makeOpp({ melds: [meld] })] }
    expect(countVisibleTiles(state).get('z7')).toBe(3)
  })

  it('ドラ表示牌をカウントする', () => {
    const state = { ...emptyState, doraIndicators: [t('m', 5)] }
    expect(countVisibleTiles(state).get('m5')).toBe(1)
  })

  it('自分の北抜きをカウントする', () => {
    const state = { ...emptyState, myNukedNorth: 2 }
    expect(countVisibleTiles(state).get('z4')).toBe(2)
  })

  it('相手の北抜きをカウントする', () => {
    const state = { ...emptyState, opponents: [makeOpp({ nukedNorthCount: 3 })] }
    expect(countVisibleTiles(state).get('z4')).toBe(3)
  })

  it('全ソースを合算してカウントする', () => {
    const state: GameState = {
      settings: DEFAULT_SETTINGS,
      myHand: [t('m', 1)],
      myNukedNorth: 0,
      opponents: [makeOpp({ discards: [t('m', 1), t('m', 1)] })],
      doraIndicators: [t('m', 1)],
    }
    expect(countVisibleTiles(state).get('m1')).toBe(4)
  })
})
