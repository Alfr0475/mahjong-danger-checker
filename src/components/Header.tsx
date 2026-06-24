import type { Dispatch } from 'react'
import type { Action } from '../state/actions'
import type { GameSettings, Tile } from '../types'
import { tileName } from '../logic/tiles'

interface HeaderProps {
  settings: GameSettings
  doraIndicators: Tile[]
  dispatch: Dispatch<Action>
}

export default function Header({ settings, doraIndicators, dispatch }: HeaderProps) {
  function handlePlayersChange() {
    const next: 3 | 4 = settings.players === 4 ? 3 : 4
    dispatch({ type: 'OPEN_OVERLAY', overlay: { kind: 'reset-confirm', pendingPlayers: next } })
  }

  return (
    <header className="bg-indigo-800 text-white px-3 py-2">
      <div className="flex items-center gap-3">
        <button
          onClick={handlePlayersChange}
          className="bg-indigo-600 hover:bg-indigo-500 px-2 py-1 rounded font-bold text-xs"
        >
          {settings.players === 4 ? '四麻' : '三麻'}
        </button>

        <label className="flex items-center gap-1 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.allowKuitan}
            onChange={() => dispatch({ type: 'UPDATE_SETTINGS', settings: { ...settings, allowKuitan: !settings.allowKuitan } })}
            className="w-3.5 h-3.5"
          />
          <span className="text-xs">喰いタン</span>
        </label>

        <label className="flex items-center gap-1 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.allowAttozuke}
            onChange={() => dispatch({ type: 'UPDATE_SETTINGS', settings: { ...settings, allowAttozuke: !settings.allowAttozuke } })}
            className="w-3.5 h-3.5"
          />
          <span className="text-xs">あと付け</span>
        </label>

        <button
          onClick={() => dispatch({ type: 'NEXT_ROUND' })}
          className="ml-auto bg-emerald-600 hover:bg-emerald-500 px-2 py-1 rounded font-bold text-xs"
        >
          次の局
        </button>
      </div>

      <div className="flex items-center gap-1 mt-1.5 flex-wrap">
        <span className="text-xs text-indigo-300">ドラ:</span>
        {doraIndicators.map((tile, i) => (
          <button
            key={i}
            onClick={() => dispatch({ type: 'REMOVE_DORA_INDICATOR', index: i })}
            className="bg-yellow-400 text-black text-xs font-bold px-1.5 py-0.5 rounded hover:bg-yellow-300"
          >
            {tileName(tile)}
          </button>
        ))}
        {doraIndicators.length < 5 && (
          <button
            onClick={() => dispatch({ type: 'OPEN_OVERLAY', overlay: { kind: 'dora-select' } })}
            className="bg-indigo-600 hover:bg-indigo-500 text-xs px-1.5 py-0.5 rounded"
          >
            ＋
          </button>
        )}
      </div>
    </header>
  )
}
