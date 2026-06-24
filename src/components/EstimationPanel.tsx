import type { HandEstimationResult } from '../types'

interface EstimationPanelProps {
  estimationResults: HandEstimationResult[]
}

export default function EstimationPanel({ estimationResults }: EstimationPanelProps) {
  const relevant = estimationResults.filter(r => r.possibleHands.length > 0)

  if (relevant.length === 0) return null

  return (
    <section className="bg-white mt-1 p-3">
      <h2 className="text-sm font-bold text-gray-700 mb-2">手役推定</h2>
      <div className="space-y-3">
        {relevant.map(result => (
          <div key={result.opponentId}>
            <p className="text-xs font-bold text-gray-600 mb-1">相手{result.opponentId}</p>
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
