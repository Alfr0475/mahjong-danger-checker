import type { Dispatch } from 'react'
import type { Action } from '../state/actions'
import type { ActiveTab, OpponentData } from '../types'

interface TabBarProps {
  activeTab: ActiveTab
  opponents: OpponentData[]
  players: 3 | 4
  dispatch: Dispatch<Action>
}

export default function TabBar({ activeTab, opponents, players, dispatch }: TabBarProps) {
  const tabs: { id: ActiveTab; label: string }[] = [
    { id: 'self', label: '自分' },
    { id: 'A', label: '相手A' },
    { id: 'B', label: '相手B' },
    ...(players === 4 ? [{ id: 'C' as ActiveTab, label: '相手C' }] : []),
  ]

  return (
    <nav className="bg-indigo-700 flex">
      {tabs.map(({ id, label }) => {
        const opp = opponents.find(o => o.id === id)
        const isActive = activeTab === id
        const meldCount = opp?.melds.length ?? 0

        return (
          <button
            key={id}
            onClick={() => dispatch({ type: 'SET_ACTIVE_TAB', tab: id })}
            className={[
              'flex-1 py-2 text-xs font-medium relative',
              isActive
                ? 'text-white border-b-2 border-white'
                : 'text-indigo-300 hover:text-white',
            ].join(' ')}
          >
            {label}
            {opp?.isRiichi && (
              <span className="ml-0.5 text-yellow-300 font-bold">R</span>
            )}
            {!opp?.isRiichi && meldCount > 0 && (
              <span className="ml-0.5 bg-indigo-500 text-white text-[10px] rounded-full px-1">
                {meldCount}
              </span>
            )}
          </button>
        )
      })}
    </nav>
  )
}
