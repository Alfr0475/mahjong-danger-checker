import { useReducer, useMemo, useCallback } from 'react'
import { reducer, initialState } from './state/reducer'
import { countVisibleTiles, tileKey, previousTurn } from './logic/tiles'
import { calcRiichiSafety } from './logic/safety'
import { calcDanger } from './logic/danger'
import { estimateHands } from './logic/estimation'
import Header from './components/Header'
import TabBar from './components/TabBar'
import TilePanel from './components/TilePanel'
import HandDangerArea from './components/HandDangerArea'
import OpponentArea from './components/OpponentArea'
import EstimationPanel from './components/EstimationPanel'
import TileDetailOverlay from './components/overlays/TileDetailOverlay'
import MeldInputOverlay from './components/overlays/MeldInputOverlay'
import DoraSelectOverlay from './components/overlays/DoraSelectOverlay'
import ResetConfirmModal from './components/overlays/ResetConfirmModal'
import StartGameModal from './components/overlays/StartGameModal'
import type { Tile } from './types'

export default function App() {
  const [state, dispatch] = useReducer(reducer, initialState)
  const { gameState, activeTab, overlay, currentTurn } = state

  const computed = useMemo(() => {
    const visible = countVisibleTiles(gameState)
    const safetyResultsPerTile = gameState.myHand.map(tile =>
      calcRiichiSafety(tile, gameState, visible)
    )
    const dangerResults = calcDanger(gameState.myHand, safetyResultsPerTile)
    const estimationResults = gameState.opponents
      .filter(opp => opp.melds.length > 0 && !opp.isRiichi)
      .map(opp => estimateHands(opp, gameState.settings, gameState))
    return { visible, safetyResultsPerTile, dangerResults, estimationResults }
  }, [gameState])

  const handleTileSelect = useCallback(
    (tile: Tile) => {
      if (activeTab === 'self') {
        dispatch({ type: 'ADD_TILE_TO_HAND', tile })
      } else {
        dispatch({ type: 'ADD_DISCARD', opponentId: activeTab, tile })
      }
    },
    [activeTab]
  )

  const activeOpponent = activeTab !== 'self'
    ? gameState.opponents.find(o => o.id === activeTab)
    : null

  // 前の手番プレイヤーの最後の捨て牌（鳴かれた場合は calledDiscards の末尾を fallback）
  const prevDiscard = useMemo(() => {
    if (currentTurn === null) return null
    const prev = previousTurn(currentTurn, gameState.settings.players)
    if (prev === 'self') return null
    const prevOpp = gameState.opponents.find(o => o.id === prev)
    if (!prevOpp) return null
    const d = prevOpp.discards
    const c = prevOpp.calledDiscards
    return (d.length > 0 ? d[d.length - 1] : null) ?? (c.length > 0 ? c[c.length - 1] : null)
  }, [currentTurn, gameState])

  const overlayOpen = overlay.kind !== 'none'

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="max-w-sm mx-auto relative">
        <div className="sticky top-0 z-10">
          <Header
            settings={gameState.settings}
            doraIndicators={gameState.doraIndicators}
            dispatch={dispatch}
          />
          <TabBar
            activeTab={activeTab}
            currentTurn={currentTurn}
            opponents={gameState.opponents}
            players={gameState.settings.players}
            dispatch={dispatch}
          />
          <TilePanel
            visible={computed.visible}
            myHandCount={gameState.myHand.length}
            players={gameState.settings.players}
            activeTab={activeTab}
            currentTurn={currentTurn}
            prevDiscard={prevDiscard}
            onTileSelect={handleTileSelect}
            disabled={overlayOpen}
          />
        </div>

        <div className="pb-4">
          <HandDangerArea
            myHand={gameState.myHand}
            dangerResults={computed.dangerResults}
            players={gameState.settings.players}
            myNukedNorth={gameState.myNukedNorth}
            hasRiichiOpponent={gameState.opponents.some(o => o.isRiichi)}
            currentTurn={currentTurn}
            dispatch={dispatch}
          />

          {activeOpponent && (
            <OpponentArea
              opponent={activeOpponent}
              dispatch={dispatch}
            />
          )}

          <EstimationPanel
            estimationResults={computed.estimationResults}
            players={gameState.settings.players}
          />
        </div>

        {overlay.kind === 'tile-detail' && (() => {
          const idx = gameState.myHand.findIndex(t => tileKey(t) === tileKey(overlay.tile))
          return (
            <TileDetailOverlay
              tile={overlay.tile}
              dangerResult={computed.dangerResults[idx]}
              safetyResults={computed.safetyResultsPerTile[idx] ?? []}
              dispatch={dispatch}
            />
          )
        })()}

        {overlay.kind === 'meld-input' && (
          <MeldInputOverlay
            opponentId={overlay.opponentId}
            visible={computed.visible}
            players={gameState.settings.players}
            dispatch={dispatch}
          />
        )}

        {overlay.kind === 'dora-select' && (
          <DoraSelectOverlay
            visible={computed.visible}
            players={gameState.settings.players}
            dispatch={dispatch}
          />
        )}

        {overlay.kind === 'reset-confirm' && (
          <ResetConfirmModal
            pendingPlayers={overlay.pendingPlayers}
            dispatch={dispatch}
          />
        )}

        {overlay.kind === 'start-game' && (
          <StartGameModal
            players={gameState.settings.players}
            dispatch={dispatch}
          />
        )}
      </div>
    </div>
  )
}
