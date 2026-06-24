import type { ActiveTab, Tile, VisibleTileCount } from '../types'
import { tileKey, tileName } from '../logic/tiles'

interface TilePanelProps {
  visible: VisibleTileCount
  myHandCount: number
  players: 3 | 4
  activeTab: ActiveTab
  currentTurn: ActiveTab | null
  prevDiscard: Tile | null
  onTileSelect: (tile: Tile) => void
  disabled?: boolean
}

const SUIT_TEXT: Record<string, string> = {
  m: 'text-red-600',
  p: 'text-blue-600',
  s: 'text-green-700',
  z: 'text-slate-700',
}

const ALL_MANZU: Tile[] = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => ({ suit: 'm', number: n as Tile['number'] }))
const ALL_PINZU: Tile[] = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => ({ suit: 'p', number: n as Tile['number'] }))
const ALL_SOUZU: Tile[] = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => ({ suit: 's', number: n as Tile['number'] }))
const ALL_JIHAI: Tile[] = [1, 2, 3, 4, 5, 6, 7].map(n => ({ suit: 'z', number: n as Tile['number'] }))

export default function TilePanel({
  visible, myHandCount, players, activeTab, currentTurn, prevDiscard, onTileSelect, disabled = false,
}: TilePanelProps) {
  // 自分の手番中はツモ(14枚目)を引けるよう上限を14に緩和
  const handLimit = activeTab === 'self' && currentTurn === 'self' ? 14 : 13
  const handFull = activeTab === 'self' && myHandCount >= handLimit

  function isTileDisabled(tile: Tile): boolean {
    if (disabled || handFull) return true
    return (visible.get(tileKey(tile)) ?? 0) >= 4
  }

  const manzu = players === 3
    ? ALL_MANZU.filter(t => t.number === 1 || t.number === 9)
    : ALL_MANZU

  const rows: Tile[][] = [manzu, ALL_PINZU, ALL_SOUZU, ALL_JIHAI]

  return (
    <section className="bg-gray-200 px-2 py-1.5 space-y-1">
      {prevDiscard && (
        <div className="flex items-center gap-1.5 pb-0.5">
          <span className="text-[10px] text-gray-500">前の捨て牌</span>
          <span className={`text-xs font-bold px-1.5 py-0.5 bg-amber-50 border border-amber-300 rounded ${SUIT_TEXT[prevDiscard.suit]}`}>
            {tileName(prevDiscard)}
          </span>
        </div>
      )}
      {rows.map((row, ri) => (
        <div key={ri} className="flex gap-1">
          {row.map(tile => {
            const off = isTileDisabled(tile)
            return (
              <button
                key={tileKey(tile)}
                disabled={off}
                onClick={() => onTileSelect(tile)}
                className={[
                  'w-9 h-11 rounded text-xs font-bold border select-none',
                  off
                    ? 'bg-gray-300 text-gray-400 border-gray-300 cursor-not-allowed opacity-50'
                    : `bg-amber-50 border-amber-300 hover:bg-amber-100 active:bg-amber-200 ${SUIT_TEXT[tile.suit]}`,
                ].join(' ')}
              >
                {tileName(tile)}
              </button>
            )
          })}
        </div>
      ))}
    </section>
  )
}
