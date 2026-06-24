import { createPortal } from 'react-dom'
import type { Dispatch } from 'react'
import type { Action } from '../../state/actions'
import type { DangerLevel, DangerResult, RiichiSafetyResult, Tile } from '../../types'
import { tileName } from '../../logic/tiles'

interface TileDetailOverlayProps {
  tile: Tile
  dangerResult: DangerResult | undefined
  safetyResults: RiichiSafetyResult[]
  dispatch: Dispatch<Action>
}

const DANGER_DISPLAY: Record<DangerLevel, { symbol: string; label: string; color: string }> = {
  safe:    { symbol: '◎', label: '安全',     color: 'text-green-600' },
  caution: { symbol: '○', label: '比較的安全', color: 'text-lime-600' },
  warning: { symbol: '△', label: '注意',     color: 'text-yellow-600' },
  danger:  { symbol: '×', label: '危険',     color: 'text-red-600' },
}

export default function TileDetailOverlay({ tile, dangerResult, safetyResults, dispatch }: TileDetailOverlayProps) {
  function close() {
    dispatch({ type: 'CLOSE_OVERLAY' })
  }

  const level = dangerResult?.level ?? 'safe'
  const display = DANGER_DISPLAY[level]

  return createPortal(
    <>
      <div className="fixed inset-0 bg-black/50 z-20" onClick={close} />
      <div className="fixed inset-x-0 bottom-0 z-30 bg-white rounded-t-2xl shadow-xl p-4 max-h-[60vh] overflow-y-auto">
        <div className="w-10 h-1 bg-gray-300 rounded mx-auto mb-4" />

        <h3 className="text-base font-bold text-gray-800 mb-1">
          {tileName(tile)} の危険度
        </h3>

        {dangerResult ? (
          <p className={`text-lg font-bold mb-3 ${display.color}`}>
            {display.symbol} {display.label}
          </p>
        ) : (
          <p className="text-gray-400 text-sm mb-3">リーチ相手なし</p>
        )}

        {safetyResults.length > 0 && (
          <ul className="space-y-2 text-sm">
            {safetyResults.map(r => (
              <li key={r.opponentId} className="text-gray-700">
                • {r.reason}
              </li>
            ))}
          </ul>
        )}

        <button
          onClick={close}
          className="mt-4 w-full py-2 bg-gray-100 hover:bg-gray-200 rounded text-sm text-gray-700"
        >
          閉じる
        </button>
      </div>
    </>,
    document.body
  )
}
