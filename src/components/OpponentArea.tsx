import type { Dispatch } from 'react'
import type { Action } from '../state/actions'
import type { Meld, OpponentData } from '../types'
import { tileName } from '../logic/tiles'

interface OpponentAreaProps {
  opponent: OpponentData
  dispatch: Dispatch<Action>
}

const MELD_TYPE_LABEL: Record<string, string> = {
  pon: 'ポン', chi: 'チー', kan: 'カン', 'added-kan': '加槓', 'closed-kan': '暗槓',
}

const SUIT_TEXT: Record<string, string> = {
  m: 'text-red-600',
  p: 'text-blue-600',
  s: 'text-green-700',
  z: 'text-slate-700',
}

function MeldDisplay({ meld }: { meld: Meld }) {
  return (
    <span className="inline-flex items-center gap-0.5 bg-gray-100 rounded px-1.5 py-0.5 text-xs">
      <span className="text-gray-500 mr-0.5">{MELD_TYPE_LABEL[meld.type]}:</span>
      {meld.tiles.map((t, i) => (
        <span key={i} className={`font-bold ${SUIT_TEXT[t.suit]}`}>{tileName(t)}</span>
      ))}
    </span>
  )
}

export default function OpponentArea({ opponent, dispatch }: OpponentAreaProps) {
  const { id, discards, melds, isRiichi, riichiDiscardIndex } = opponent

  function handleRiichiToggle() {
    if (isRiichi) {
      dispatch({ type: 'CLEAR_RIICHI', opponentId: id })
    } else {
      dispatch({ type: 'SET_RIICHI', opponentId: id })
    }
  }

  function handleAddMeld() {
    dispatch({ type: 'OPEN_OVERLAY', overlay: { kind: 'meld-input', opponentId: id } })
  }

  function handleDiscardTap(index: number) {
    if (!isRiichi) return
    dispatch({ type: 'SET_RIICHI_DISCARD_INDEX', opponentId: id, index })
  }

  return (
    <section className="bg-white p-3 mt-1">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-sm font-bold text-gray-700">
          {isRiichi && <span className="mr-1 text-yellow-600 text-xs font-bold">リーチ中</span>}
          {isRiichi && riichiDiscardIndex === null && (
            <span className="text-xs font-normal text-orange-500">← 捨て牌をタップして宣言牌を選択</span>
          )}
        </h2>
        <div className="flex gap-2">
          <button
            onClick={handleAddMeld}
            disabled={isRiichi}
            className={[
              'text-xs px-2 py-1 rounded',
              isRiichi
                ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                : 'bg-indigo-100 hover:bg-indigo-200 text-indigo-700',
            ].join(' ')}
          >
            ＋ 鳴き
          </button>
          <button
            onClick={handleRiichiToggle}
            className={[
              'text-xs px-2 py-1 rounded font-bold',
              isRiichi
                ? 'bg-yellow-400 hover:bg-yellow-300 text-black'
                : 'bg-gray-200 hover:bg-gray-300 text-gray-700',
            ].join(' ')}
          >
            {isRiichi ? 'リーチ解除' : 'リーチ'}
          </button>
        </div>
      </div>

      <div className="mb-2">
        <p className="text-xs text-gray-500 mb-1">捨て牌</p>
        {discards.length === 0 ? (
          <p className="text-xs text-gray-400">なし</p>
        ) : (
          <div className="flex flex-wrap gap-1">
            {discards.map((tile, i) => {
              const isRiichiTile = riichiDiscardIndex === i

              return (
                <button
                  key={i}
                  onClick={() => handleDiscardTap(i)}
                  disabled={!isRiichi}
                  className={[
                    'text-xs font-bold px-1.5 py-0.5 rounded border',
                    isRiichiTile
                      ? 'bg-yellow-100 border-yellow-500 outline outline-1 outline-yellow-400'
                      : isRiichi
                        ? 'bg-gray-50 border-gray-200 hover:bg-yellow-50 hover:border-yellow-300 cursor-pointer'
                        : 'bg-gray-50 border-gray-200',
                    SUIT_TEXT[tile.suit],
                  ].join(' ')}
                >
                  {isRiichiTile ? `[${tileName(tile)}]` : tileName(tile)}
                </button>
              )
            })}
          </div>
        )}
      </div>

      {melds.length > 0 && (
        <div>
          <p className="text-xs text-gray-500 mb-1">副露</p>
          <div className="flex flex-wrap gap-1">
            {melds.map((meld, i) => (
              <MeldDisplay key={i} meld={meld} />
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
