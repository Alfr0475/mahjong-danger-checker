import { createPortal } from 'react-dom'
import type { Dispatch } from 'react'
import type { Action } from '../../state/actions'
import type { OpponentId, Tile } from '../../types'
import { tileName } from '../../logic/tiles'

interface RiichiSelectOverlayProps {
  opponentId: OpponentId
  discards: Tile[]
  dispatch: Dispatch<Action>
}

const SUIT_TEXT: Record<string, string> = {
  m: 'text-red-600',
  p: 'text-blue-600',
  s: 'text-green-700',
  z: 'text-slate-700',
}

export default function RiichiSelectOverlay({ opponentId, discards, dispatch }: RiichiSelectOverlayProps) {
  function cancel() {
    dispatch({ type: 'CLOSE_OVERLAY' })
  }

  function select(tile: Tile) {
    dispatch({ type: 'SET_RIICHI', opponentId, riichiDiscard: tile })
    dispatch({ type: 'CLOSE_OVERLAY' })
  }

  return createPortal(
    <>
      <div className="fixed inset-0 bg-black/50 z-20" onClick={cancel} />
      <div className="fixed inset-x-0 bottom-0 z-30 bg-white rounded-t-2xl shadow-xl p-4">
        <div className="w-10 h-1 bg-gray-300 rounded mx-auto mb-4" />

        <h3 className="text-sm font-bold text-gray-800 mb-3">
          相手{opponentId} のリーチ宣言牌を選んでください
        </h3>

        {discards.length === 0 ? (
          <p className="text-sm text-gray-400 mb-4">捨て牌がありません</p>
        ) : (
          <div className="flex flex-wrap gap-2 mb-4">
            {discards.map((tile, i) => (
              <button
                key={i}
                onClick={() => select(tile)}
                className={[
                  'w-11 h-12 rounded border-2 text-sm font-bold',
                  'bg-amber-50 border-amber-300 hover:bg-amber-100',
                  SUIT_TEXT[tile.suit],
                ].join(' ')}
              >
                {tileName(tile)}
              </button>
            ))}
          </div>
        )}

        <button
          onClick={cancel}
          className="w-full py-2 bg-gray-100 hover:bg-gray-200 rounded text-sm text-gray-700"
        >
          キャンセル
        </button>
      </div>
    </>,
    document.body
  )
}
