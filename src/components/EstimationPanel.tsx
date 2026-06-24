import type { HandEstimationResult, OpponentId } from '../types'
import { getPositionLabel } from '../logic/tiles'

interface EstimationPanelProps {
  estimationResults: HandEstimationResult[]
  players: 3 | 4
}

export default function EstimationPanel({ estimationResults, players }: EstimationPanelProps) {
  const relevant = estimationResults.filter(r => r.possibleHands.length > 0)

  if (relevant.length === 0) return null

  return (
    <section className="bg-white mt-1 p-3">
      <h2 className="text-sm font-bold text-gray-700 mb-2">手役推定</h2>
      <div className="space-y-3">
        {relevant.map(result => (
          <div key={result.opponentId}>
            <p className="text-xs font-bold text-gray-600 mb-1">
              {getPositionLabel(result.opponentId as OpponentId, players)}
            </p>
            <ul className="space-y-1">
              {result.possibleHands.map((hand, i) => (
                <li key={i} className="text-xs">
                  <span className="text-gray-800 font-medium">・{hand.name}</span>
                  {hand.dangerNote && (
                    <span className="text-orange-600 ml-1">（{hand.dangerNote}）</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  )
}
