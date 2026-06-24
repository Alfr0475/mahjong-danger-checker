import type { ActiveTab, AppState, GameState, OpponentData, Tile } from '../types'
import { DEFAULT_SETTINGS } from '../types'
import type { Action } from './actions'
import { nextTurn, previousTurn } from '../logic/tiles'

const SUIT_ORDER: Record<string, number> = { m: 0, p: 1, s: 2, z: 3 }

function sortHand(hand: Tile[]): Tile[] {
  return [...hand].sort((a, b) =>
    SUIT_ORDER[a.suit] - SUIT_ORDER[b.suit] || a.number - b.number
  )
}

function createOpponents(players: 3 | 4): OpponentData[] {
  const ids = players === 3 ? (['A', 'B'] as const) : (['A', 'B', 'C'] as const)
  return ids.map((id) => ({
    id,
    discards: [],
    calledDiscards: [],
    melds: [],
    isRiichi: false,
    riichiDiscardIndex: null,
    nukedNorthCount: 0,
  }))
}

function initialGameState(): GameState {
  return {
    settings: DEFAULT_SETTINGS,
    myHand: [],
    myNukedNorth: 0,
    opponents: createOpponents(DEFAULT_SETTINGS.players),
    doraIndicators: [],
  }
}

export const initialState: AppState = {
  gameState: initialGameState(),
  activeTab: 'self',
  overlay: { kind: 'none' },
  currentTurn: null,
}

function updateOpponent(
  state: AppState,
  id: string,
  updater: (opp: OpponentData) => OpponentData,
): AppState {
  return {
    ...state,
    gameState: {
      ...state.gameState,
      opponents: state.gameState.opponents.map(opp =>
        opp.id === id ? updater(opp) : opp
      ),
    },
  }
}

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'RESET_GAME':
      return { ...initialState, gameState: initialGameState() }

    case 'NEXT_ROUND': {
      const { settings } = state.gameState
      return {
        ...initialState,
        gameState: {
          settings,
          myHand: [],
          myNukedNorth: 0,
          opponents: createOpponents(settings.players),
          doraIndicators: [],
        },
      }
    }

    case 'CHANGE_PLAYERS': {
      const newSettings = { ...DEFAULT_SETTINGS, players: action.players }
      return {
        ...initialState,
        gameState: {
          ...initialGameState(),
          settings: newSettings,
          opponents: createOpponents(action.players),
        },
      }
    }

    case 'START_GAME':
      return {
        ...state,
        currentTurn: action.startingPlayer,
        activeTab: action.startingPlayer,
        overlay: { kind: 'none' },
      }

    case 'DISCARD_FROM_HAND': {
      const hand = state.gameState.myHand
      const newHand = sortHand(hand.filter((_, i) => i !== action.index))
      const players = state.gameState.settings.players
      const next: ActiveTab = state.currentTurn
        ? nextTurn(state.currentTurn, players)
        : state.currentTurn ?? 'self'
      return {
        ...state,
        gameState: { ...state.gameState, myHand: newHand },
        currentTurn: next,
        activeTab: next,
      }
    }

    case 'SET_ACTIVE_TAB':
      return { ...state, activeTab: action.tab }

    case 'OPEN_OVERLAY':
      return { ...state, overlay: action.overlay }

    case 'CLOSE_OVERLAY':
      return { ...state, overlay: { kind: 'none' } }

    case 'UPDATE_SETTINGS': {
      const playersChanged = action.settings.players !== state.gameState.settings.players
      if (playersChanged) return state
      return {
        ...state,
        gameState: { ...state.gameState, settings: action.settings },
      }
    }

    case 'ADD_TILE_TO_HAND': {
      const hand = state.gameState.myHand
      const limit = state.currentTurn === 'self' ? 14 : 13
      if (hand.length >= limit) return state
      return {
        ...state,
        gameState: { ...state.gameState, myHand: [...hand, action.tile] },
      }
    }

    case 'REMOVE_TILE_FROM_HAND': {
      const hand = state.gameState.myHand
      return {
        ...state,
        gameState: {
          ...state.gameState,
          myHand: hand.filter((_, i) => i !== action.index),
        },
      }
    }

    case 'ADD_DISCARD': {
      const updated = updateOpponent(state, action.opponentId, opp => {
        const newDiscards = [...opp.discards, action.tile]
        // リーチ中で宣言牌未選択なら今追加した牌を宣言牌にする
        const newIndex = opp.isRiichi && opp.riichiDiscardIndex === null
          ? newDiscards.length - 1
          : opp.riichiDiscardIndex
        return { ...opp, discards: newDiscards, riichiDiscardIndex: newIndex }
      })
      if (state.currentTurn !== null && action.opponentId === state.currentTurn) {
        const players = state.gameState.settings.players
        const next: ActiveTab = nextTurn(state.currentTurn, players)
        return { ...updated, currentTurn: next, activeTab: next }
      }
      return updated
    }

    case 'ADD_MELD': {
      let result = updateOpponent(state, action.opponentId, opp => ({
        ...opp,
        melds: [...opp.melds, action.meld],
      }))
      // チー/ポン/明槓: 直前に捨てた相手の最後の捨て牌を取り除く（鳴かれた牌なので）
      const isOpenCall = action.meld.type !== 'closed-kan' && action.meld.type !== 'added-kan'
      if (state.currentTurn !== null && isOpenCall) {
        const players = state.gameState.settings.players
        const prev = previousTurn(state.currentTurn, players)
        if (prev !== 'self') {
          result = updateOpponent(result, prev, opp => {
            const calledTile = opp.discards[opp.discards.length - 1]
            return {
              ...opp,
              discards: opp.discards.slice(0, -1),
              // 鳴かれた牌を calledDiscards に保持（現物判定で参照できるようにする）
              calledDiscards: calledTile ? [...opp.calledDiscards, calledTile] : opp.calledDiscards,
              // riichiDiscardIndex がその最後の牌を指していたらクリア
              riichiDiscardIndex: opp.riichiDiscardIndex !== null && opp.riichiDiscardIndex >= opp.discards.length - 1
                ? null
                : opp.riichiDiscardIndex,
            }
          })
        }
        return { ...result, currentTurn: action.opponentId, activeTab: action.opponentId }
      }
      if (state.currentTurn !== null) {
        return { ...result, currentTurn: action.opponentId, activeTab: action.opponentId }
      }
      return result
    }

    case 'SET_RIICHI':
      return updateOpponent(state, action.opponentId, opp => ({
        ...opp,
        isRiichi: true,
        riichiDiscardIndex: null,
      }))

    case 'SET_RIICHI_DISCARD_INDEX':
      return updateOpponent(state, action.opponentId, opp => ({
        ...opp,
        // 同じインデックスをタップしたらクリア（トグル）
        riichiDiscardIndex: opp.riichiDiscardIndex === action.index ? null : action.index,
      }))

    case 'CLEAR_RIICHI':
      return updateOpponent(state, action.opponentId, opp => ({
        ...opp,
        isRiichi: false,
        riichiDiscardIndex: null,
      }))

    case 'NUKE_NORTH':
      return updateOpponent(state, action.opponentId, opp => ({
        ...opp,
        nukedNorthCount: opp.nukedNorthCount + 1,
      }))

    case 'NUKE_NORTH_SELF':
      return {
        ...state,
        gameState: {
          ...state.gameState,
          myNukedNorth: state.gameState.myNukedNorth + 1,
        },
      }

    case 'ADD_DORA_INDICATOR': {
      const indicators = state.gameState.doraIndicators
      if (indicators.length >= 5) return state
      return {
        ...state,
        gameState: {
          ...state.gameState,
          doraIndicators: [...indicators, action.tile],
        },
      }
    }

    case 'REMOVE_DORA_INDICATOR': {
      const indicators = state.gameState.doraIndicators
      return {
        ...state,
        gameState: {
          ...state.gameState,
          doraIndicators: indicators.filter((_, i) => i !== action.index),
        },
      }
    }

    default:
      return state
  }
}
