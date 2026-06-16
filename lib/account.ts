import { MatchResult, Player } from './types'

export interface PlayerAccount {
  id: string
  name: string
  wins: number
  losses: number
  goalsScored: number
  goalsConceded: number
  matchCount: number
  coins: number
  seasonPoints: number
  streak: number
  bestStreak: number
  createdAt: number
}

export interface MatchAward {
  coins: number
  points: number
  bonuses: string[]
}

export interface AgentStat {
  playerId: string
  playerName: string
  teamCode: string
  wins: number
  losses: number
  goalsScored: number
  goalsConceded: number
  matchCount: number
}

export interface MatchHistoryEntry {
  id: string
  date: number
  myPlayer: string
  myTeam: string
  myFlag: string
  oppPlayer: string
  oppTeam: string
  oppFlag: string
  myScore: number
  oppScore: number
  won: boolean
}

const ACCOUNT_KEY = 'zc_account'
const AGENT_STATS_KEY = 'zc_agent_stats'
const HISTORY_KEY = 'zc_history'

export function getAccount(): PlayerAccount | null {
  if (typeof window === 'undefined') return null
  try { return JSON.parse(localStorage.getItem(ACCOUNT_KEY) ?? 'null') } catch { return null }
}

export function createAccount(name: string): PlayerAccount {
  const account: PlayerAccount = {
    id: `p-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: name.slice(0, 16).toUpperCase().replace(/[^A-Z0-9]/g, '_'),
    wins: 0, losses: 0, goalsScored: 0, goalsConceded: 0, matchCount: 0,
    coins: 0, seasonPoints: 0, streak: 0, bestStreak: 0,
    createdAt: Date.now(),
  }
  localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account))
  return account
}

export function recordMatchForAccount(result: MatchResult, myPlayerId: string): MatchAward {
  const account = getAccount()
  if (!account) return { coins: 0, points: 0, bonuses: [] }
  const isA = result.playerA.id === myPlayerId
  const won = result.winnerId === myPlayerId
  const me = isA ? result.playerA : result.playerB
  const opp = isA ? result.playerB : result.playerA
  const myTeam = isA ? result.teamA : result.teamB
  const oppTeam = isA ? result.teamB : result.teamA
  const myScore = isA ? result.scoreA : result.scoreB
  const oppScore = isA ? result.scoreB : result.scoreA

  // ── Rewards: ZC Coins + season points ──
  const prevStreak = account.streak ?? 0
  const newStreak = won ? prevStreak + 1 : 0
  const bonuses: string[] = []
  let coins = won ? 100 : 20
  let points = won ? 25 : 5
  if (won && myScore >= 3) { coins += 50; points += 10; bonuses.push('HAT-TRICK HERO +50') }
  if (won && oppScore === 0) { coins += 30; points += 8; bonuses.push('CLEAN SHEET +30') }
  if (won && newStreak >= 3) { coins += 40; points += 12; bonuses.push(`${newStreak}-WIN STREAK +40`) }
  coins += Math.max(0, (myScore - oppScore)) * 5  // margin bonus

  localStorage.setItem(ACCOUNT_KEY, JSON.stringify({
    ...account,
    wins: account.wins + (won ? 1 : 0),
    losses: account.losses + (won ? 0 : 1),
    goalsScored: account.goalsScored + myScore,
    goalsConceded: account.goalsConceded + oppScore,
    matchCount: account.matchCount + 1,
    coins: (account.coins ?? 0) + coins,
    seasonPoints: (account.seasonPoints ?? 0) + points,
    streak: newStreak,
    bestStreak: Math.max(account.bestStreak ?? 0, newStreak),
  }))

  // Append to match history (most recent first, capped at 40)
  const entry: MatchHistoryEntry = {
    id: result.id, date: result.createdAt || Date.now(),
    myPlayer: me.shortName, myTeam: myTeam.code, myFlag: myTeam.flag,
    oppPlayer: opp.shortName, oppTeam: oppTeam.code, oppFlag: oppTeam.flag,
    myScore, oppScore, won,
  }
  const history = getHistory()
  localStorage.setItem(HISTORY_KEY, JSON.stringify([entry, ...history].slice(0, 40)))

  return { coins, points, bonuses }
}

export function getHistory(): MatchHistoryEntry[] {
  if (typeof window === 'undefined') return []
  try { return JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]') } catch { return [] }
}

export function getAgentStats(): Record<string, AgentStat> {
  if (typeof window === 'undefined') return {}
  try { return JSON.parse(localStorage.getItem(AGENT_STATS_KEY) ?? '{}') } catch { return {} }
}

export function recordMatchForAgents(result: MatchResult): void {
  if (typeof window === 'undefined') return
  const stats = getAgentStats()
  const pairs: [Player, number, number][] = [
    [result.playerA, result.scoreA, result.scoreB],
    [result.playerB, result.scoreB, result.scoreA],
  ]
  for (const [player, myScore, oppScore] of pairs) {
    const prev = stats[player.id] ?? {
      playerId: player.id, playerName: player.shortName, teamCode: player.teamCode,
      wins: 0, losses: 0, goalsScored: 0, goalsConceded: 0, matchCount: 0,
    }
    stats[player.id] = {
      ...prev,
      wins: prev.wins + (result.winnerId === player.id ? 1 : 0),
      losses: prev.losses + (result.winnerId !== player.id ? 1 : 0),
      goalsScored: prev.goalsScored + myScore,
      goalsConceded: prev.goalsConceded + oppScore,
      matchCount: prev.matchCount + 1,
    }
  }
  localStorage.setItem(AGENT_STATS_KEY, JSON.stringify(stats))
}
