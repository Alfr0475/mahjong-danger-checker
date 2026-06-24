import type { ActiveTab, GameState, OpponentId, Suit, Tile, VisibleTileCount } from '../types'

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

// 4人: A=上家, B=対面, C=下家 / 3人: A=上家, B=下家
export function getPositionLabel(id: OpponentId, players: 3 | 4): string {
  if (players === 3) return id === 'A' ? '上家' : '下家'
  if (id === 'A') return '上家'
  if (id === 'B') return '対面'
  return '下家'
}

// 手番順: 自分 → 下家(C/B) → 対面(B) → 上家(A) → 自分
export function nextTurn(current: ActiveTab, players: 3 | 4): ActiveTab {
  const order: ActiveTab[] = players === 4
    ? ['self', 'C', 'B', 'A']
    : ['self', 'B', 'A']
  const idx = order.indexOf(current)
  return order[(idx + 1) % order.length]
}

export function previousTurn(current: ActiveTab, players: 3 | 4): ActiveTab {
  const order: ActiveTab[] = players === 4
    ? ['self', 'C', 'B', 'A']
    : ['self', 'B', 'A']
  const idx = order.indexOf(current)
  return order[(idx - 1 + order.length) % order.length]
}
