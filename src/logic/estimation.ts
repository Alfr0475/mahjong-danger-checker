import type { OpponentData, GameSettings, HandEstimationResult } from '../types'

export function estimateHands(
  _opponent: OpponentData,
  _settings: GameSettings,
): HandEstimationResult {
  return { opponentId: _opponent.id, possibleHands: [] }
}
