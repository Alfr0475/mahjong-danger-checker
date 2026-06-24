import { createPortal } from 'react-dom'
import type { Dispatch } from 'react'
import type { Action } from '../../state/actions'
import type { ActiveTab } from '../../types'
import { getPositionLabel } from '../../logic/tiles'

interface StartGameModalProps {
  players: 3 | 4
  dispatch: Dispatch<Action>
}

export default function StartGameModal({ players, dispatch }: StartGameModalProps) {
  function cancel() {
    dispatch({ type: 'CLOSE_OVERLAY' })
  }

  function start(player: ActiveTab) {
    dispatch({ type: 'START_GAME', startingPlayer: player })
  }

  // ボタン: 自分→下家→対面→上家 の表示順（ターン順）
  const turnOrder: ActiveTab[] = players === 4
    ? ['self', 'C', 'B', 'A']
    : ['self', 'B', 'A']

  function labelFor(id: ActiveTab): string {
    if (id === 'self') return '自分'
    return getPositionLabel(id as 'A' | 'B' | 'C', players)
  }

  return createPortal(
    <>
      <div className="fixed inset-0 bg-black/50 z-20" onClick={cancel} />
      <div className="fixed inset-0 z-30 flex items-center justify-center p-4">
        <div className="bg-white rounded-xl shadow-xl p-5 w-full max-w-xs">
          <p className="text-sm font-bold text-gray-800 mb-1">ゲーム開始</p>
          <p className="text-xs text-gray-500 mb-4">誰からスタートしますか？</p>

          <div className="grid grid-cols-2 gap-2 mb-4">
            {turnOrder.map(id => (
              <button
                key={id}
                onClick={() => start(id)}
                className="py-3 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg text-sm font-bold text-indigo-700"
              >
                {labelFor(id)}
              </button>
            ))}
          </div>

          <button
            onClick={cancel}
            className="w-full py-2 bg-gray-100 hover:bg-gray-200 rounded text-sm text-gray-600"
          >
            キャンセル
          </button>
        </div>
      </div>
    </>,
    document.body
  )
}
