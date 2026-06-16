'use client'

import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react'
import { Player, Team, MatchResult } from '@/lib/types'
import { runMatch } from '@/lib/match-engine'
import { TEAMS } from '@/lib/players-data'
import { recordMatchForAgents } from '@/lib/account'

export interface LiveMatch {
  id: string
  result: MatchResult
  playerA: Player
  teamA: Team
  playerB: Player
  teamB: Team
  currentIdx: number
  scoreA: number
  scoreB: number
  finished: boolean
  finishedAt: number
  minute: number
}

interface LiveMatchCtx {
  matches: LiveMatch[]
  getMatch: (id: string) => LiveMatch | undefined
}

const Ctx = createContext<LiveMatchCtx>({ matches: [], getMatch: () => undefined })

function pickPair(): [Player, Team, Player, Team] {
  const shuffled = [...TEAMS].sort(() => Math.random() - 0.5)
  const tA = shuffled[0]
  const tB = shuffled[1]
  const pA = tA.players[Math.floor(Math.random() * tA.players.length)]
  const pB = tB.players[Math.floor(Math.random() * tB.players.length)]
  return [pA, tA, pB, tB]
}

function createLiveMatch(): LiveMatch {
  const [pA, tA, pB, tB] = pickPair()
  const result = runMatch(pA, tA, pB, tB)
  return {
    id: `live-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    result, playerA: pA, teamA: tA, playerB: pB, teamB: tB,
    currentIdx: -1, scoreA: 0, scoreB: 0,
    finished: false, finishedAt: 0, minute: 0,
  }
}

const TICK_MS = 3800  // advance one possession every ~4s
const RESTART_DELAY = 12000  // 12s break between matches

export function LiveMatchProvider({ children }: { children: React.ReactNode }) {
  const [matches, setMatches] = useState<LiveMatch[]>([])
  const initialized = useRef(false)

  useEffect(() => {
    if (initialized.current) return
    initialized.current = true
    setMatches([createLiveMatch(), createLiveMatch(), createLiveMatch(), createLiveMatch()])
  }, [])

  useEffect(() => {
    if (matches.length === 0) return
    const interval = setInterval(() => {
      setMatches(prev => prev.map(m => {
        // Restart a finished match after delay
        if (m.finished) {
          if (Date.now() - m.finishedAt > RESTART_DELAY) return createLiveMatch()
          return m
        }

        const next = m.currentIdx + 1
        if (next >= m.result.possessions.length) {
          recordMatchForAgents(m.result)
          return { ...m, finished: true, finishedAt: Date.now() }
        }

        const p = m.result.possessions[next]
        const scoredA = p.attackerId === m.playerA.id && p.scored
        const scoredB = p.attackerId === m.playerB.id && p.scored

        // Minute: 10 possessions ≈ 90 minutes
        const minute = Math.round((next / m.result.possessions.length) * 90)

        return {
          ...m,
          currentIdx: next,
          scoreA: m.scoreA + (scoredA ? 1 : 0),
          scoreB: m.scoreB + (scoredB ? 1 : 0),
          minute,
        }
      }))
    }, TICK_MS)

    return () => clearInterval(interval)
  }, [matches.length])

  const getMatch = useCallback((id: string) => matches.find(m => m.id === id), [matches])

  return <Ctx.Provider value={{ matches, getMatch }}>{children}</Ctx.Provider>
}

export function useLiveMatches() { return useContext(Ctx) }
