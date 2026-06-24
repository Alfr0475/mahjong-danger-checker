import type { ActiveTab, AppState, GameState, OpponentData, Tile } from '../types'
import { DEFAULT_SETTINGS } from '../types'
import type { Action } from './actions'
import { nextTurn } from '../logic/tiles'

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
    melds: [],
    isRiichi: false,
    riichiDiscard: null,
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
      const updated = updateOpponent(state, action.opponentId, opp => ({
        ...opp,
        discards: [...opp.discards, action.tile],
      }))
      if (state.currentTurn !== null && action.opponentId === state.currentTurn) {
        const players = state.gameState.settings.players
        const next: ActiveTab = nextTurn(state.currentTurn, players)
        return { ...updated, currentTurn: next, activeTab: next }
      }
      return updated
    }

    case 'ADD_MELD': {
      const withMeld = updateOpponent(state, action.opponentId, opp => ({
        ...opp,
        melds: [...opp.melds, action.meld],
      }))
      // 鳴き後はその相手が打牌するので手番をその相手に移す
      if (state.currentTurn !== null) {
        return { ...withMeld, currentTurn: action.opponentId, activeTab: action.opponentId }
      }
      return withMeld
    }

    case 'SET_RIICHI':
      return updateOpponent(state, action.opponentId, opp => ({
        ...opp,
        isRiichi: true,
        riichiDiscard: action.riichiDiscard,
      }))

    case 'CLEAR_RIICHI':
      return updateOpponent(state, action.opponentId, opp => ({
        ...opp,
        isRiichi: false,
        riichiDiscard: null,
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
