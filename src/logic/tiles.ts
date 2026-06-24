import type { GameState, Suit, Tile, VisibleTileCount } from '../types'

export function tileKey(tile: Tile): string {
  return `${tile.suit}${tile.number}`
}

export function countVisibleTiles(state: GameState): VisibleTileCount {
  const count = new Map<string, number>()

  const inc = (tile: Tile) => {
    const key = tileKey(tile)
    count.set(key, (count.get(key) ?? 0) + 1)
  }

  state.myHand.forEach(inc)

  for (let i = 0; i < state.myNukedNorth; i++) {
    inc({ suit: 'z', number: 4 })
  }

  for (const opp of state.opponents) {
    opp.discards.forEach(inc)
    opp.melds.forEach(meld => meld.tiles.forEach(inc))
    for (let i = 0; i < opp.nukedNorthCount; i++) {
      inc({ suit: 'z', number: 4 })
    }
  }

  state.doraIndicators.forEach(inc)

  return count
}

const SUJI_PAIRS: [number, number][] = [
  [1, 4], [2, 5], [3, 6], [4, 7], [5, 8], [6, 9],
]

export function getSujiNumbers(n: number): number[] {
  const result: number[] = []
  for (const [a, b] of SUJI_PAIRS) {
    if (a === n) result.push(b)
    if (b === n) result.push(a)
  }
  return result
}

const HONOR_NAMES: Record<number, string> = {
  1: '東', 2: '南', 3: '西', 4: '北', 5: '白', 6: '発', 7: '中',
}

export function tileName(tile: Tile): string {
  if (tile.suit === 'z') return HONOR_NAMES[tile.number] ?? '?'
  return `${tile.number}${tile.suit}`
}

export function getVisible(suit: Suit, n: number, visibleCount: VisibleTileCount): number {
  if (n < 1 || n > 9) return 0
  return visibleCount.get(`${suit}${n}`) ?? 0
}
