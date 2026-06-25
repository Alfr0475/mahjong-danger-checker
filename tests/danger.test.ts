import { describe, it, expect } from 'vitest'
import { calcDanger } from '../src/logic/danger'
import type { OpponentId, RiichiSafetyResult, SafetyLabel, Suit, Tile } from '../src/types'

const t = (suit: Suit, n: number): Tile => ({ suit, number: n as Tile['number'] })

function r(opponentId: OpponentId, label: SafetyLabel): RiichiSafetyResult {
  return { opponentId, label, reason: `dummy-${opponentId}-${label}` }
}

// ──────────────────────────────────────────────────────
describe('calcDanger', () => {
  it('リーチ相手なし（空配列）→ 全牌 safe', () => {
    const hand = [t('m', 1), t('p', 5), t('z', 7)]
    const results = calcDanger(hand, [[], [], []])
    expect(results.every(r => r.level === 'safe')).toBe(true)
  })

  it('手牌空 → 空配列を返す', () => {
    expect(calcDanger([], [])).toEqual([])
  })

  describe('スコアマッピング（単一リーチ相手）', () => {
    const cases: Array<[SafetyLabel, string]> = [
      ['safe', 'safe'],
      ['no-chance', 'safe'],
      ['omote-suji', 'caution'],
      ['naka-suji', 'caution'],
      ['kata-suji', 'caution'],
      ['one-chance', 'warning'],
      ['ura-suji', 'warning'],
      ['matagi-suji', 'warning'],
      ['aida-yonken', 'danger'],
      ['honor-danger', 'danger'],
      ['danger', 'danger'],
    ]
    for (const [label, expectedLevel] of cases) {
      it(`label=${label} → DangerLevel=${expectedLevel}`, () => {
        const hand = [t('m', 1)]
        const safetyResults = [[r('A', label)]]
        const results = calcDanger(hand, safetyResults)
        expect(results[0].level).toBe(expectedLevel)
      })
    }
  })

  describe('複数リーチ相手 → 最大スコアで判定', () => {
    it('A=safe, B=danger → danger', () => {
      const hand = [t('m', 1)]
      const results = calcDanger(hand, [[r('A', 'safe'), r('B', 'danger')]])
      expect(results[0].level).toBe('danger')
    })

    it('A=omote-suji, B=one-chance → warning', () => {
      const hand = [t('m', 1)]
      const results = calcDanger(hand, [[r('A', 'omote-suji'), r('B', 'one-chance')]])
      expect(results[0].level).toBe('warning')
    })

    it('A=no-chance, B=no-chance → safe (スコア合計でなく最大値)', () => {
      const hand = [t('m', 1)]
      const results = calcDanger(hand, [[r('A', 'no-chance'), r('B', 'no-chance')]])
      expect(results[0].level).toBe('safe')
    })
  })

  describe('result に牌情報が含まれる', () => {
    it('result.tile は入力の牌と同じ', () => {
      const hand = [t('m', 3), t('s', 9)]
      const results = calcDanger(hand, [[r('A', 'danger')], [r('A', 'safe')]])
      expect(results[0].tile).toEqual(t('m', 3))
      expect(results[1].tile).toEqual(t('s', 9))
    })

    it('result.reasons にはすべての相手の reason が含まれる', () => {
      const hand = [t('m', 1)]
      const safety = [[r('A', 'danger'), r('B', 'safe')]]
      const results = calcDanger(hand, safety)
      expect(results[0].reasons).toContain('dummy-A-danger')
      expect(results[0].reasons).toContain('dummy-B-safe')
    })
  })
})
