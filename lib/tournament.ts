'use client'

import { TEAMS, getPlayerById, getTeamByPlayerCode } from './players-data'
import { runMatch } from './match-engine'
import { Player, Team } from './types'

export interface TPlayer { playerId: string; teamCode: string; flag: string; name: string }
export interface TMatch {
  a: TPlayer; b: TPlayer
  winner?: 'a' | 'b'
  scoreA?: number; scoreB?: number
  isYours?: boolean
}
export interface TournamentState {
  id: string
  yourPlayerId: string
  round: number                 // 0=R16, 1=QF, 2=SF, 3=Final
  matches: TMatch[]
  yourMatchIdx: number          // -1 when not active
  status: 'active' | 'eliminated' | 'champion'
  championName?: string
  championFlag?: string
}

export const ROUND_NAMES = ['ROUND OF 16', 'QUARTER-FINAL', 'SEMI-FINAL', 'FINAL']
const KEY = 'zc_tournament'

function bestPlayer(team: Team): Player {
  return [...team.players].sort((a, b) => b.overall - a.overall)[0]
}
function toTP(playerId: string): TPlayer {
  const p = getPlayerById(playerId)!
  const t = getTeamByPlayerCode(p.teamCode)!
  return { playerId: p.id, teamCode: t.code, flag: t.flag, name: p.shortName }
}

// Resolve a non-user match instantly via the sim engine.
function resolve(m: TMatch) {
  const pa = getPlayerById(m.a.playerId)!; const ta = getTeamByPlayerCode(pa.teamCode)!
  const pb = getPlayerById(m.b.playerId)!; const tb = getTeamByPlayerCode(pb.teamCode)!
  const r = runMatch(pa, ta, pb, tb)
  m.scoreA = r.scoreA; m.scoreB = r.scoreB
  m.winner = r.winnerId === pa.id ? 'a' : 'b'
}

function buildRound(slots: TPlayer[], yourPlayerId: string): { matches: TMatch[]; yourMatchIdx: number } {
  const matches: TMatch[] = []
  let yourMatchIdx = -1
  for (let i = 0; i < slots.length; i += 2) {
    const mine = slots[i].playerId === yourPlayerId || slots[i + 1].playerId === yourPlayerId
    const m: TMatch = { a: slots[i], b: slots[i + 1], isYours: mine }
    if (mine) yourMatchIdx = matches.length
    else resolve(m)
    matches.push(m)
  }
  return { matches, yourMatchIdx }
}

export function createTournament(yourPlayerId: string): TournamentState {
  const you = getPlayerById(yourPlayerId)!
  const slots: TPlayer[] = TEAMS.map(t => {
    const pid = t.code === you.teamCode ? yourPlayerId : bestPlayer(t).id
    return toTP(pid)
  })
  // shuffle
  for (let i = slots.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [slots[i], slots[j]] = [slots[j], slots[i]] }
  const { matches, yourMatchIdx } = buildRound(slots, yourPlayerId)
  const state: TournamentState = {
    id: `t-${Date.now()}`, yourPlayerId, round: 0, matches, yourMatchIdx, status: 'active',
  }
  save(state)
  return state
}

// Apply the user's match outcome and advance the bracket.
export function applyUserResult(state: TournamentState, youWon: boolean, youScore: number, oppScore: number): TournamentState {
  const m = state.matches[state.yourMatchIdx]
  if (!m) return state
  const youAreA = m.a.playerId === state.yourPlayerId
  m.scoreA = youAreA ? youScore : oppScore
  m.scoreB = youAreA ? oppScore : youScore
  m.winner = (youWon === youAreA) ? 'a' : 'b'

  if (!youWon) { state.status = 'eliminated'; state.yourMatchIdx = -1; save(state); return state }

  // Winners advance
  const winners: TPlayer[] = state.matches.map(mm => (mm.winner === 'a' ? mm.a : mm.b))
  if (winners.length === 1) {
    state.status = 'champion'
    state.championName = winners[0].name; state.championFlag = winners[0].flag
    state.yourMatchIdx = -1; save(state); return state
  }
  const { matches, yourMatchIdx } = buildRound(winners, state.yourPlayerId)
  state.round += 1; state.matches = matches; state.yourMatchIdx = yourMatchIdx
  save(state)
  return state
}

export function save(s: TournamentState) {
  if (typeof window !== 'undefined') localStorage.setItem(KEY, JSON.stringify(s))
}
export function load(): TournamentState | null {
  if (typeof window === 'undefined') return null
  try { return JSON.parse(localStorage.getItem(KEY) ?? 'null') } catch { return null }
}
export function clear() {
  if (typeof window !== 'undefined') localStorage.removeItem(KEY)
}
