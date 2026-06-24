import { createPortal } from 'react-dom'
import type { Dispatch } from 'react'
import type { Action } from '../../state/actions'
import type { Tile, VisibleTileCount } from '../../types'
import { tileKey, tileName } from '../../logic/tiles'

interface DoraSelectOverlayProps {
  visible: VisibleTileCount
  players: 3 | 4
  dispatch: Dispatch<Action>
}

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

export default function DoraSelectOverlay({ visible, players, dispatch }: DoraSelectOverlayProps) {
  function cancel() {
    dispatch({ type: 'CLOSE_OVERLAY' })
  }

  function select(tile: Tile) {
    dispatch({ type: 'ADD_DORA_INDICATOR', tile })
    dispatch({ type: 'CLOSE_OVERLAY' })
  }

  const manzu = players === 3 ? ALL_MANZU.filter(t => t.number === 1 || t.number === 9) : ALL_MANZU
  const rows: Tile[][] = [manzu, ALL_PINZU, ALL_SOUZU, ALL_JIHAI]

  return createPortal(
    <>
      <div className="fixed inset-0 bg-black/50 z-20" onClick={cancel} />
      <div className="fixed inset-x-0 bottom-0 z-30 bg-white rounded-t-2xl shadow-xl p-4">
        <div className="w-10 h-1 bg-gray-300 rounded mx-auto mb-3" />

        <h3 className="text-sm font-bold text-gray-800 mb-3">ドラ表示牌を選んでください</h3>

        <div className="space-y-1 mb-3">
          {rows.map((row, ri) => (
            <div key={ri} className="flex gap-1">
              {row.map(tile => {
                const used = (visible.get(tileKey(tile)) ?? 0) >= 4
                return (
                  <button
                    key={tileKey(tile)}
                    disabled={used}
                    onClick={() => select(tile)}
                    className={[
                      'w-9 h-10 rounded text-xs font-bold border',
                      used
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
