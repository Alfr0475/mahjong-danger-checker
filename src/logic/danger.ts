import type { DangerLevel, DangerResult, RiichiSafetyResult, Tile } from '../types'
import { LABEL_SCORE } from './safety'

function scoreToDangerLevel(score: number): DangerLevel {
  if (score <= 1) return 'safe'
  if (score === 2) return 'caution'
  if (score <= 4) return 'warning'  // one-chance(3), ura-suji(4)
  return 'danger'                    // honor-danger(5), danger(6)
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
