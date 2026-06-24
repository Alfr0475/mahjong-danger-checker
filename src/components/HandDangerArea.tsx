import type { Dispatch } from 'react'
import type { Action } from '../state/actions'
import type { ActiveTab, DangerLevel, DangerResult, Tile } from '../types'
import { tileName } from '../logic/tiles'

interface HandDangerAreaProps {
  myHand: Tile[]
  dangerResults: DangerResult[]
  players: 3 | 4
  myNukedNorth: number
  hasRiichiOpponent: boolean
  currentTurn: ActiveTab | null
  dispatch: Dispatch<Action>
}

const DANGER_DISPLAY: Record<DangerLevel, { symbol: string; bg: string; text: string }> = {
  safe:    { symbol: '◎', bg: 'bg-green-500',  text: 'text-white' },
  caution: { symbol: '○', bg: 'bg-lime-400',   text: 'text-black' },
  warning: { symbol: '△', bg: 'bg-yellow-400', text: 'text-black' },
  danger:  { symbol: '×', bg: 'bg-red-500',    text: 'text-white' },
}

const SUIT_TEXT: Record<string, string> = {
  m: 'text-red-600',
  p: 'text-blue-600',
  s: 'text-green-700',
  z: 'text-slate-700',
}

export default function HandDangerArea({
  myHand, dangerResults, players, myNukedNorth, hasRiichiOpponent, currentTurn, dispatch,
}: HandDangerAreaProps) {
  const isSelfTurn = currentTurn === 'self'
  const isDrawMode = isSelfTurn && myHand.length < 14
  const isDiscardMode = isSelfTurn && myHand.length === 14

  function handleTileTap(tile: Tile) {
    dispatch({ type: 'OPEN_OVERLAY', overlay: { kind: 'tile-detail', tile } })
  }

  function handleNukeNorth(index: number) {
    dispatch({ type: 'NUKE_NORTH_SELF' })
    dispatch({ type: 'REMOVE_TILE_FROM_HAND', index })
  }

  function handleRemoveTile(index: number) {
    dispatch({ type: 'REMOVE_TILE_FROM_HAND', index })
  }

  function handleDiscard(index: number) {
    dispatch({ type: 'DISCARD_FROM_HAND', index })
  }

  function handleOpenStartGame() {
    dispatch({ type: 'OPEN_OVERLAY', overlay: { kind: 'start-game' } })
  }

  return (
    <section className="bg-white p-3 mt-1">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-sm font-bold text-gray-700">
          手牌
          {isDrawMode && (
            <span className="ml-2 text-xs font-normal text-indigo-600">ツモ牌をタップ</span>
          )}
          {isDiscardMode && (
            <span className="ml-2 text-xs font-normal text-orange-600">「切る」で打牌</span>
          )}
        </h2>
        <div className="flex items-center gap-2">
          {players === 3 && myNukedNorth > 0 && (
            <span className="text-xs text-gray-500">北抜き: {myNukedNorth}枚</span>
          )}
          {currentTurn === null && (
            <button
              onClick={handleOpenStartGame}
              className="text-xs px-2 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded font-bold"
            >
              ゲーム開始
            </button>
          )}
        </div>
      </div>

      {myHand.length === 0 ? (
        <p className="text-xs text-gray-400 py-2">牌を入力してください</p>
      ) : (
        <>
          {!hasRiichiOpponent && !isSelfTurn && (
            <p className="text-xs text-gray-400 mb-2">リーチ相手なし</p>
          )}
          <div className="flex gap-1 flex-wrap">
            {myHand.map((tile, i) => {
              const dr = dangerResults[i]
              const display = dr ? DANGER_DISPLAY[dr.level] : null
              const isNorth = players === 3 && tile.suit === 'z' && tile.number === 4

              return (
                <div key={i} className="flex flex-col items-center">
                  <div className="relative">
                    <button
                      onClick={() => handleTileTap(tile)}
                      className={[
                        'w-[26px] h-[34px] rounded text-[11px] font-bold border',
                        isDiscardMode
                          ? 'bg-orange-50 border-orange-300 hover:bg-orange-100'
                          : 'bg-amber-50 border-amber-300 hover:bg-amber-100',
                        SUIT_TEXT[tile.suit],
                      ].join(' ')}
                    >
                      {tileName(tile)}
                    </button>
                    <button
                      onClick={() => handleRemoveTile(i)}
                      className="absolute -top-1 -right-1 w-4 h-4 bg-gray-400 hover:bg-gray-500 text-white text-[9px] rounded-full flex items-center justify-center leading-none"
                      title="修正"
                    >
                      ✕
                    </button>
                  </div>

                  {/* 危険度インジケーター */}
                  {display && hasRiichiOpponent && !isDiscardMode ? (
                    <div className={`w-[26px] h-[14px] ${display.bg} ${display.text} text-[10px] flex items-center justify-center rounded-b font-bold`}>
                      {display.symbol}
                    </div>
                  ) : !isDiscardMode ? (
                    <div className="w-[26px] h-[14px] bg-gray-300 text-gray-400 text-[10px] flex items-center justify-center rounded-b">
                      —
                    </div>
                  ) : null}

                  {/* 打牌ボタン（ツモ後14枚時） */}
                  {isDiscardMode && (
                    <button
                      onClick={() => handleDiscard(i)}
                      className="w-[26px] mt-0.5 text-[10px] bg-orange-500 hover:bg-orange-600 text-white rounded font-bold py-0.5 leading-tight"
                    >
                      切
                    </button>
                  )}

                  {/* 北抜きボタン（三麻） */}
                  {isNorth && !isDiscardMode && (
                    <button
                      onClick={() => handleNukeNorth(i)}
                      className="mt-0.5 text-[9px] bg-indigo-100 hover:bg-indigo-200 text-indigo-700 px-1 rounded"
                    >
                      抜く
                    </button>
                  )}
                  {/* 三麻ツモ後の北: 抜くと再ツモになるので切るボタンの代わりに */}
                  {isNorth && isDiscardMode && (
                    <button
                      onClick={() => handleNukeNorth(i)}
                      className="w-[26px] mt-0.5 text-[9px] bg-indigo-500 hover:bg-indigo-600 text-white rounded font-bold py-0.5 leading-tight"
                    >
                      抜く
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        </>
      )}

      {/* ゲーム未開始時のCTA */}
      {currentTurn === null && myHand.length > 0 && (
        <p className="mt-2 text-xs text-gray-400">
          ↑「ゲーム開始」で手番管理を開始できます
        </p>
      )}
    </section>
  )
}
