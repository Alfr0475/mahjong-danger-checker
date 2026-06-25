import type { DangerLevel, DangerResult, RiichiSafetyResult, Tile } from '../types'
import { LABEL_SCORE } from './safety'

function scoreToDangerLevel(score: number): DangerLevel {
  if (score <= 1) return 'safe'
  if (score <= 4) return 'caution'   // omote-suji(2), naka-suji(3), kata-suji(4)
  if (score <= 7) return 'warning'   // one-chance(5), ura-suji(6), matagi-suji(7)
  return 'danger'                    // aida-yonken(8), honor-danger(9), danger(10)
}

export function calcDanger(
  myHand: Tile[],
  safetyResults: RiichiSafetyResult[][],
): DangerResult[] {
  return myHand.map((tile, i) => {
    const results = safetyResults[i] ?? []

    if (results.length === 0) {
      return { tile, level: 'safe', reasons: [] }
    }

    const maxScore = Math.max(...results.map(r => LABEL_SCORE[r.label]))
    return {
      tile,
      level: scoreToDangerLevel(maxScore),
      reasons: results.map(r => r.reason),
    }
  })
}
