import { describe, it, expect } from 'vitest'
import { countVisibleTiles } from '../src/logic/tiles'
import type { GameState } from '../src/types'
import { DEFAULT_SETTINGS } from '../src/types'

const emptyGameState: GameState = {
  settings: DEFAULT_SETTINGS,
  myHand: [],
  myNukedNorth: 0,
  opponents: [],
  doraIndicators: [],
}

describe('countVisibleTiles', () => {
  it('空の状態で空のMapを返す', () => {
    const result = countVisibleTiles(emptyGameState)
    expect(result.size).toBe(0)
  })
})
