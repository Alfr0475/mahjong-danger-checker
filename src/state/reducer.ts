import type { AppState, GameState, OpponentData } from '../types'
import { DEFAULT_SETTINGS } from '../types'
import type { Action } from './actions'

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
}

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'RESET_GAME':
      return { ...initialState, gameState: initialGameState() }
    case 'SET_ACTIVE_TAB':
      return { ...state, activeTab: action.tab }
    case 'OPEN_OVERLAY':
      return { ...state, overlay: action.overlay }
    case 'CLOSE_OVERLAY':
      return { ...state, overlay: { kind: 'none' } }
    case 'UPDATE_SETTINGS': {
      const playersChanged = action.settings.players !== state.gameState.settings.players
      if (playersChanged) {
        return state
      }
      return {
        ...state,
        gameState: { ...state.gameState, settings: action.settings },
      }
    }
    default:
      return state
  }
}
