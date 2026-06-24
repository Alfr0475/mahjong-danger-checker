import { createPortal } from 'react-dom'
import type { Dispatch } from 'react'
import type { Action } from '../../state/actions'

interface ResetConfirmModalProps {
  pendingPlayers: 3 | 4
  dispatch: Dispatch<Action>
}

export default function ResetConfirmModal({ pendingPlayers, dispatch }: ResetConfirmModalProps) {
  function cancel() {
    dispatch({ type: 'CLOSE_OVERLAY' })
  }

  function confirm() {
    dispatch({ type: 'CHANGE_PLAYERS', players: pendingPlayers })
    dispatch({ type: 'CLOSE_OVERLAY' })
  }

  return createPortal(
    <>
      <div className="fixed inset-0 bg-black/50 z-20" onClick={cancel} />
      <div className="fixed inset-0 z-30 flex items-center justify-center p-4">
        <div className="bg-white rounded-xl shadow-xl p-5 w-full max-w-xs">
          <p className="text-sm font-bold text-gray-800 mb-2">
            {pendingPlayers === 3 ? '三麻' : '四麻'}に切り替えます
          </p>
          <p className="text-sm text-gray-600 mb-4">
            現在の入力データはリセットされます。
          </p>
          <div className="flex gap-2">
            <button
              onClick={cancel}
              className="flex-1 py-2 bg-gray-100 hover:bg-gray-200 rounded text-sm text-gray-700"
            >
              キャンセル
            </button>
            <button
              onClick={confirm}
              className="flex-1 py-2 bg-red-500 hover:bg-red-600 text-white rounded text-sm font-bold"
            >
              OK
            </button>
          </div>
        </div>
      </div>
    </>,
    document.body
  )
}
