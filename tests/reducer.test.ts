import { describe, it, expect } from 'vitest'
import { reducer, initialState } from '../src/state/reducer'
import { DEFAULT_SETTINGS } from '../src/types'
import type { Suit, Tile } from '../src/types'

const t = (suit: Suit, n: number): Tile => ({ suit, number: n as Tile['number'] })

// ──────────────────────────────────────────────────────
describe('reducer', () => {
  // ─────── 手牌操作
  describe('ADD_TILE_TO_HAND', () => {
    it('手牌に牌を追加する', () => {
      const next = reducer(initialState, { type: 'ADD_TILE_TO_HAND', tile: t('m', 5) })
      expect(next.gameState.myHand).toHaveLength(1)
      expect(next.gameState.myHand[0]).toEqual(t('m', 5))
    })

    it('手牌が13枚のとき追加しない', () => {
      let state = initialState
      for (let i = 0; i < 13; i++) {
        state = reducer(state, { type: 'ADD_TILE_TO_HAND', tile: t('m', 1) })
      }
      const next = reducer(state, { type: 'ADD_TILE_TO_HAND', tile: t('p', 1) })
      expect(next.gameState.myHand).toHaveLength(13)
    })
  })

  describe('REMOVE_TILE_FROM_HAND', () => {
    it('指定インデックスの牌を削除する', () => {
      const withTiles = reducer(
        reducer(initialState, { type: 'ADD_TILE_TO_HAND', tile: t('m', 1) }),
        { type: 'ADD_TILE_TO_HAND', tile: t('p', 2) }
      )
      const next = reducer(withTiles, { type: 'REMOVE_TILE_FROM_HAND', index: 0 })
      expect(next.gameState.myHand).toHaveLength(1)
      expect(next.gameState.myHand[0]).toEqual(t('p', 2))
    })
  })

  // ─────── 捨て牌
  describe('ADD_DISCARD', () => {
    it('相手の捨て牌に追加する', () => {
      const next = reducer(initialState, {
        type: 'ADD_DISCARD',
        opponentId: 'A',
        tile: t('m', 5),
      })
      const oppA = next.gameState.opponents.find(o => o.id === 'A')!
      expect(oppA.discards).toHaveLength(1)
      expect(oppA.discards[0]).toEqual(t('m', 5))
    })

    it('他の相手の状態を変更しない', () => {
      const next = reducer(initialState, {
        type: 'ADD_DISCARD',
        opponentId: 'A',
        tile: t('m', 5),
      })
      const oppB = next.gameState.opponents.find(o => o.id === 'B')!
      expect(oppB.discards).toHaveLength(0)
    })
  })

  // ─────── リーチ
  describe('SET_RIICHI', () => {
    it('isRiichi=true かつ riichiDiscardIndex=null になる', () => {
      const next = reducer(initialState, {
        type: 'SET_RIICHI',
        opponentId: 'A',
      })
      const oppA = next.gameState.opponents.find(o => o.id === 'A')!
      expect(oppA.isRiichi).toBe(true)
      expect(oppA.riichiDiscardIndex).toBeNull()
    })
  })

  describe('SET_RIICHI_DISCARD_INDEX', () => {
    it('riichiDiscardIndex をセットできる', () => {
      const withRiichi = reducer(initialState, { type: 'SET_RIICHI', opponentId: 'A' })
      const next = reducer(withRiichi, {
        type: 'SET_RIICHI_DISCARD_INDEX', opponentId: 'A', index: 2,
      })
      const oppA = next.gameState.opponents.find(o => o.id === 'A')!
      expect(oppA.riichiDiscardIndex).toBe(2)
    })

    it('同じインデックスをセットするとトグルでnullになる', () => {
      const withRiichi = reducer(initialState, { type: 'SET_RIICHI', opponentId: 'A' })
      const withIdx = reducer(withRiichi, {
        type: 'SET_RIICHI_DISCARD_INDEX', opponentId: 'A', index: 2,
      })
      const next = reducer(withIdx, {
        type: 'SET_RIICHI_DISCARD_INDEX', opponentId: 'A', index: 2,
      })
      const oppA = next.gameState.opponents.find(o => o.id === 'A')!
      expect(oppA.riichiDiscardIndex).toBeNull()
    })
  })

  describe('CLEAR_RIICHI', () => {
    it('isRiichi=false かつ riichiDiscardIndex=null に戻る', () => {
      const withRiichi = reducer(initialState, { type: 'SET_RIICHI', opponentId: 'A' })
      const withIdx = reducer(withRiichi, {
        type: 'SET_RIICHI_DISCARD_INDEX', opponentId: 'A', index: 0,
      })
      const next = reducer(withIdx, { type: 'CLEAR_RIICHI', opponentId: 'A' })
      const oppA = next.gameState.opponents.find(o => o.id === 'A')!
      expect(oppA.isRiichi).toBe(false)
      expect(oppA.riichiDiscardIndex).toBeNull()
    })
  })

  // ─────── 副露
  describe('ADD_MELD', () => {
    it('相手の副露に追加する', () => {
      const meld = { type: 'pon' as const, tiles: [t('z', 7), t('z', 7), t('z', 7)] }
      const next = reducer(initialState, {
        type: 'ADD_MELD',
        opponentId: 'A',
        meld,
      })
      const oppA = next.gameState.opponents.find(o => o.id === 'A')!
      expect(oppA.melds).toHaveLength(1)
      expect(oppA.melds[0].type).toBe('pon')
    })
  })

  // ─────── 北抜き
  describe('NUKE_NORTH_SELF', () => {
    it('myNukedNorth をインクリメントする', () => {
      const next = reducer(initialState, { type: 'NUKE_NORTH_SELF' })
      expect(next.gameState.myNukedNorth).toBe(1)
    })

    it('複数回抜き可能', () => {
      let state = reducer(initialState, { type: 'NUKE_NORTH_SELF' })
      state = reducer(state, { type: 'NUKE_NORTH_SELF' })
      expect(state.gameState.myNukedNorth).toBe(2)
    })
  })

  describe('NUKE_NORTH（相手）', () => {
    it('相手の nukedNorthCount をインクリメントする', () => {
      const next = reducer(initialState, { type: 'NUKE_NORTH', opponentId: 'B' })
      const oppB = next.gameState.opponents.find(o => o.id === 'B')!
      expect(oppB.nukedNorthCount).toBe(1)
    })
  })

  // ─────── ドラ表示牌
  describe('ADD_DORA_INDICATOR', () => {
    it('ドラ表示牌を追加する', () => {
      const next = reducer(initialState, { type: 'ADD_DORA_INDICATOR', tile: t('m', 5) })
      expect(next.gameState.doraIndicators).toHaveLength(1)
    })

    it('5枚のときは追加しない', () => {
      let state = initialState
      for (let i = 0; i < 5; i++) {
        state = reducer(state, { type: 'ADD_DORA_INDICATOR', tile: t('m', 1) })
      }
      const next = reducer(state, { type: 'ADD_DORA_INDICATOR', tile: t('p', 1) })
      expect(next.gameState.doraIndicators).toHaveLength(5)
    })
  })

  describe('REMOVE_DORA_INDICATOR', () => {
    it('指定インデックスのドラ表示牌を削除する', () => {
      const withDora = reducer(
        reducer(initialState, { type: 'ADD_DORA_INDICATOR', tile: t('m', 1) }),
        { type: 'ADD_DORA_INDICATOR', tile: t('p', 2) }
      )
      const next = reducer(withDora, { type: 'REMOVE_DORA_INDICATOR', index: 0 })
      expect(next.gameState.doraIndicators).toHaveLength(1)
      expect(next.gameState.doraIndicators[0]).toEqual(t('p', 2))
    })
  })

  // ─────── 設定変更
  describe('UPDATE_SETTINGS', () => {
    it('allowKuitan を変更できる', () => {
      const newSettings = { ...DEFAULT_SETTINGS, allowKuitan: false }
      const next = reducer(initialState, { type: 'UPDATE_SETTINGS', settings: newSettings })
      expect(next.gameState.settings.allowKuitan).toBe(false)
    })

    it('players 変更を含む場合は無視する（CHANGE_PLAYERS を使う）', () => {
      const newSettings = { ...DEFAULT_SETTINGS, players: 3 as const }
      const next = reducer(initialState, { type: 'UPDATE_SETTINGS', settings: newSettings })
      // DEFAULT_SETTINGS.players=4 なので変化なし
      expect(next.gameState.settings.players).toBe(DEFAULT_SETTINGS.players)
    })
  })

  // ─────── 人数変更（リセット）
  describe('CHANGE_PLAYERS', () => {
    it('三麻に変更すると相手が2人になりデータがリセットされる', () => {
      const withData = reducer(initialState, { type: 'ADD_TILE_TO_HAND', tile: t('m', 5) })
      const next = reducer(withData, { type: 'CHANGE_PLAYERS', players: 3 })
      expect(next.gameState.settings.players).toBe(3)
      expect(next.gameState.myHand).toHaveLength(0)
      expect(next.gameState.opponents).toHaveLength(2)
      expect(next.gameState.opponents.map(o => o.id)).toEqual(['A', 'B'])
    })

    it('四麻に変更すると相手が3人になる', () => {
      const state = reducer(initialState, { type: 'CHANGE_PLAYERS', players: 3 })
      const next = reducer(state, { type: 'CHANGE_PLAYERS', players: 4 })
      expect(next.gameState.settings.players).toBe(4)
      expect(next.gameState.opponents).toHaveLength(3)
    })
  })

  // ─────── タブ・オーバーレイ
  describe('SET_ACTIVE_TAB', () => {
    it('activeTab を変更する', () => {
      const next = reducer(initialState, { type: 'SET_ACTIVE_TAB', tab: 'A' })
      expect(next.activeTab).toBe('A')
    })
  })

  describe('OPEN_OVERLAY / CLOSE_OVERLAY', () => {
    it('オーバーレイを開閉できる', () => {
      const opened = reducer(initialState, {
        type: 'OPEN_OVERLAY',
        overlay: { kind: 'dora-select' },
      })
      expect(opened.overlay.kind).toBe('dora-select')

      const closed = reducer(opened, { type: 'CLOSE_OVERLAY' })
      expect(closed.overlay.kind).toBe('none')
    })
  })

  // ─────── ゲームリセット
  describe('RESET_GAME', () => {
    it('全データを初期状態に戻す', () => {
      const withData = reducer(
        reducer(initialState, { type: 'ADD_TILE_TO_HAND', tile: t('m', 1) }),
        { type: 'ADD_DISCARD', opponentId: 'A', tile: t('p', 5) }
      )
      const next = reducer(withData, { type: 'RESET_GAME' })
      expect(next.gameState.myHand).toHaveLength(0)
      const oppA = next.gameState.opponents.find(o => o.id === 'A')!
      expect(oppA.discards).toHaveLength(0)
    })
  })
})
