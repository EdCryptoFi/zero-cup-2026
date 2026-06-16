export interface Player {
  id: string
  name: string            // full name
  shortName: string       // display: "VINÍCIUS JR."
  teamCode: string        // "BRA"
  position: 'FWD' | 'MID' | 'DEF'
  // 5 attributes (1-99)
  pace: number
  shooting: number
  dribbling: number
  passing: number
  physical: number
  overall: number         // avg of 5
  isStar: boolean
  specialMove: string     // "Elastico Sprint"
  specialDesc: string     // one-line desc
}

export interface Team {
  code: string            // "BRA"
  name: string            // "BRAZIL"
  flag: string            // 🇧🇷
  primaryColor: string    // jersey hex
  secondaryColor: string  // shorts hex
  socksColor: string
  bootColor: string
  players: Player[]
}

export type MatchAction = 'dribble' | 'shoot' | 'special' | 'through_ball'

export interface MatchPlay {
  playerId: string
  action: MatchAction
  success: boolean
  isGoal: boolean
  label: string
  isCrit: boolean
  damage?: number         // unused but compat
}

export interface MatchPossession {
  possession: number      // 1-10 (5 per player)
  attackerId: string
  plays: MatchPlay[]
  scored: boolean
  narrative?: string
}

// ─── Animation beats (drive-to-goal sequence) ──────────────────────
export type BeatKind =
  | 'receive'
  | 'carry'
  | 'dribble'
  | 'dribble_fail'
  | 'special_windup'
  | 'buildup'
  | 'shot'
  | 'goal'
  | 'miss'
  | 'save'

// One frame of a possession's animated drive toward goal.
export interface MatchBeat {
  kind: BeatKind
  durationMs: number
  prog: number            // 0 (start) .. 1 (opponent goal line)
  frame: import('./pixel-football').FootballFrame
  goalChance: number      // 0..100 running probability (xG-style)
  label: string
  defenderBeaten?: boolean
  shake?: boolean         // camera/HUD shake hint (shots, goals)
}

export interface MatchResult {
  id: string
  playerA: Player
  playerB: Player
  teamA: Team
  teamB: Team
  possessions: MatchPossession[]
  scoreA: number
  scoreB: number
  winnerId: string
  createdAt: number
}
