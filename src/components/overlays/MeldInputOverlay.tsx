import { createPortal } from 'react-dom'
import { useState } from 'react'
import type { Dispatch } from 'react'
import type { Action } from '../../state/actions'
import type { Meld, MeldType, OpponentId, Tile, VisibleTileCount } from '../../types'
import { tileKey, tileName } from '../../logic/tiles'

interface MeldInputOverlayProps {
  opponentId: OpponentId
  visible: VisibleTileCount
  players: 3 | 4
  dispatch: Dispatch<Action>
}

const MELD_TYPES: { type: MeldType; label: string; count: number }[] = [
  { type: 'chi',         label: 'チー',  count: 3 },
  { type: 'pon',         label: 'ポン',  count: 3 },
  { type: 'kan',         label: 'カン',  count: 4 },
  { type: 'added-kan',   label: '加槓',  count: 4 },
  { type: 'closed-kan',  label: '暗槓',  count: 4 },
]

const SUIT_TEXT: Record<string, string> = {
  m: 'text-red-600',
  p: 'text-blue-600',
  s: 'text-green-700',
  z: 'text-slate-700',
}

const ALL_MANZU: Tile[] = [1,2,3,4,5,6,7,8,9].map(n => ({ suit: 'm', number: n as Tile['number'] }))
const ALL_PINZU: Tile[] = [1,2,3,4,5,6,7,8,9].map(n => ({ suit: 'p', number: n as Tile['number'] }))
const ALL_SOUZU: Tile[] = [1,2,3,4,5,6,7,8,9].map(n => ({ suit: 's', number: n as Tile['number'] }))
const ALL_JIHAI: Tile[] = [1,2,3,4,5,6,7].map(n => ({ suit: 'z', number: n as Tile['number'] }))

export default function MeldInputOverlay({ opponentId, visible, players, dispatch }: MeldInputOverlayProps) {
  const [meldType, setMeldType] = useState<MeldType>('pon')
  const [selectedTiles, setSelectedTiles] = useState<Tile[]>([])

  const targetCount = MELD_TYPES.find(m => m.type === meldType)?.count ?? 3
  const canConfirm = selectedTiles.length === targetCount

  function cancel() {
    dispatch({ type: 'CLOSE_OVERLAY' })
  }

  function confirm() {
    if (!canConfirm) return
    const meld: Meld = { type: meldType, tiles: selectedTiles }
    dispatch({ type: 'ADD_MELD', opponentId, meld })
    dispatch({ type: 'CLOSE_OVERLAY' })
  }

  function addTile(tile: Tile) {
    if (selectedTiles.length < targetCount) {
      setSelectedTiles([...selectedTiles, tile])
    }
  }

  function removeLast() {
    setSelectedTiles(selectedTiles.slice(0, -1))
  }

  const manzu = players === 3 ? ALL_MANZU.filter(t => t.number === 1 || t.number === 9) : ALL_MANZU
  const rows: Tile[][] = [manzu, ALL_PINZU, ALL_SOUZU, ALL_JIHAI]

  return createPortal(
    <>
      <div className="fixed inset-0 bg-black/50 z-20" onClick={cancel} />
      <div className="fixed inset-x-0 bottom-0 z-30 bg-white rounded-t-2xl shadow-xl p-4 max-h-[80vh] overflow-y-auto">
        <div className="w-10 h-1 bg-gray-300 rounded mx-auto mb-3" />

        <h3 className="text-sm font-bold text-gray-800 mb-3">
          相手{opponentId} の鳴きを入力
        </h3>

        <div className="flex gap-1 mb-3 flex-wrap">
          {MELD_TYPES.map(({ type, label }) => (
            <button
              key={type}
              onClick={() => { setMeldType(type); setSelectedTiles([]) }}
              className={[
                'px-3 py-1 rounded text-xs font-bold',
                meldType === type
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200',
              ].join(' ')}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="mb-3">
          <p className="text-xs text-gray-500 mb-1">
            構成牌（{selectedTiles.length}/{targetCount}枚）
          </p>
          <div className="flex gap-1 items-center min-h-[40px] bg-gray-50 rounded p-2">
            {selectedTiles.map((tile, i) => (
              <span key={i} className={`text-sm font-bold ${SUIT_TEXT[tile.suit]}`}>
                {tileName(tile)}
              </span>
            ))}
            {selectedTiles.length > 0 && (
              <button
                onClick={removeLast}
                className="ml-auto text-xs text-gray-400 hover:text-gray-600"
              >
                ← 戻す
              </button>
            )}
          </div>
        </div>

        <div className="space-y-1 mb-3">
          {rows.map((row, ri) => (
            <div key={ri} className="flex gap-1">
              {row.map(tile => {
                const used = (visible.get(tileKey(tile)) ?? 0) >= 4
                const full = selectedTiles.length >= targetCount
                return (
                  <button
                    key={tileKey(tile)}
                    disabled={used || full}
                    onClick={() => addTile(tile)}
                    className={[
                      'w-9 h-10 rounded text-xs font-bold border',
                      (used || full)
                        ? 'bg-gray-200 text-gray-400 border-gray-200 cursor-not-allowed opacity-50'
                        : `bg-amber-50 border-amber-300 hover:bg-amber-100 ${SUIT_TEXT[tile.suit]}`,
                    ].join(' ')}
                  >
                    {tileName(tile)}
                  </button>
                )
              })}
            </div>
          ))}
        </div>

        <div className="flex gap-2">
          <button
            onClick={cancel}
            className="flex-1 py-2 bg-gray-100 hover:bg-gray-200 rounded text-sm text-gray-700"
          >
            キャンセル
          </button>
          <button
            onClick={confirm}
            disabled={!canConfirm}
            className={[
              'flex-1 py-2 rounded text-sm font-bold',
              canConfirm
                ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
                : 'bg-gray-200 text-gray-400 cursor-not-allowed',
            ].join(' ')}
          >
            確定
          </button>
        </div>
      </div>
    </>,
    document.body
  )
}
