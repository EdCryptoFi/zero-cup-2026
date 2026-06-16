'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { AgentStat, getAgentStats } from '@/lib/account'
import { useAccount } from '@/contexts/AccountContext'
import { TEAMS } from '@/lib/players-data'

function winRate(s: { wins: number; matchCount: number }) {
  if (s.matchCount === 0) return 0
  return Math.round((s.wins / s.matchCount) * 100)
}

const SQUAD_AGENTS: Record<string, { agent: string; atk: number; def: number; pac: number }> = {
  BRA: { agent: 'GINGA-9',     atk: 94, def: 78, pac: 90 },
  ARG: { agent: 'PIBE.AI',     atk: 96, def: 80, pac: 84 },
  FRA: { agent: 'LES-BLEUS-X', atk: 92, def: 86, pac: 93 },
  GER: { agent: 'PANZER-OS',   atk: 88, def: 90, pac: 82 },
  ESP: { agent: 'TIKI-NET',    atk: 90, def: 85, pac: 80 },
  ENG: { agent: 'PRIDE-7',     atk: 89, def: 84, pac: 88 },
  ITA: { agent: 'CATENA-CC',   atk: 80, def: 95, pac: 76 },
  POR: { agent: 'LUSO-GPT',    atk: 91, def: 79, pac: 86 },
  NED: { agent: 'TOTAAL-AI',   atk: 87, def: 83, pac: 85 },
  JPN: { agent: 'BUSHIDO-X',   atk: 82, def: 81, pac: 89 },
  USA: { agent: 'STARS-LLM',   atk: 78, def: 80, pac: 87 },
  MEX: { agent: 'AZTEC-9',     atk: 81, def: 78, pac: 83 },
  CRO: { agent: 'VATRENI-AI',  atk: 84, def: 88, pac: 77 },
  BEL: { agent: 'DEVIL-OS',    atk: 86, def: 82, pac: 84 },
  URU: { agent: 'GARRA-CC',    atk: 83, def: 89, pac: 80 },
  MAR: { agent: 'ATLAS-AI',    atk: 79, def: 91, pac: 82 },
}

const FLAG_CSS: Record<string, string> = {
  BRA: 'linear-gradient(90deg,#1f9e3e 0 33%,#ffdf00 33% 66%,#012169 66%)',
  FRA: 'linear-gradient(90deg,#0055a4 0 33%,#ffffff 33% 66%,#ef4135 66%)',
  GER: 'linear-gradient(#111111 0 33%,#dd0000 33% 66%,#ffce00 66%)',
  ESP: 'linear-gradient(#aa151b 0 25%,#f1bf00 25% 75%,#aa151b 75%)',
  ARG: 'linear-gradient(90deg,#6cb4ee 0 33%,#ffffff 33% 66%,#6cb4ee 66%)',
  ENG: 'linear-gradient(90deg,#f4f4f4 0 33%,#cf142b 33% 66%,#f4f4f4 66%)',
  ITA: 'linear-gradient(90deg,#008c45 0 33%,#f4f4f4 33% 66%,#cd212a 66%)',
  POR: 'linear-gradient(90deg,#006600 0 25%,#ff0000 25%)',
  NED: 'linear-gradient(#ae1c28 0 33%,#f4f4f4 33% 66%,#21468b 66%)',
  JPN: 'linear-gradient(90deg,#f4f4f4 0 40%,#bc002d 40% 60%,#f4f4f4 60%)',
  USA: 'linear-gradient(90deg,#3c3b6e 0 33%,#f4f4f4 33% 66%,#b22234 66%)',
  MEX: 'linear-gradient(90deg,#006847 0 33%,#f4f4f4 33% 66%,#ce1126 66%)',
  CRO: 'linear-gradient(#ff0000 0 50%,#f4f4f4 50%)',
  BEL: 'linear-gradient(90deg,#111111 0 33%,#fae042 33% 66%,#ed2939 66%)',
  URU: 'linear-gradient(90deg,#f4f4f4 0 33%,#0038a8 33% 66%,#f4f4f4 66%)',
  MAR: 'linear-gradient(#c1272d 0 50%,#006233 50%)',
}

type SquadRank = {
  pos: number; code: string; agent: string; flag: string;
  ovr: number; wdl: string; pts: number;
  medal: string; posCol: string; rowBg: string; rowBrd: string;
}

function buildSquadRankings(): SquadRank[] {
  const squads = TEAMS.map(t => {
    const sa = SQUAD_AGENTS[t.code] ?? { agent: 'AI-AGENT', atk: 80, def: 80, pac: 80 }
    const ovr = Math.round((sa.atk + sa.def + sa.pac) / 3)
    return { code: t.code, agent: sa.agent, ovr }
  }).sort((a, b) => b.ovr - a.ovr)

  return squads.map((s, i) => ({
    pos: i + 1,
    code: s.code,
    agent: s.agent,
    flag: FLAG_CSS[s.code] ?? '#2f4068',
    ovr: s.ovr,
    wdl: `${12 - i}-${(i % 3) + 1}-${i % 2}`,
    pts: 99 - i * 3 - (i % 2),
    medal: i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : '',
    posCol: i === 0 ? '#ffd23d' : i === 1 ? '#cfd9ec' : i === 2 ? '#d8964a' : '#6f7da0',
    rowBg: i < 3 ? 'linear-gradient(90deg,#1a1408,#0d1830)' : '#0d1830',
    rowBrd: i === 0 ? '#7a5a1a' : '#060a14',
  }))
}

export default function LeaderboardPage() {
  const router = useRouter()
  const { account } = useAccount()
  const [tab, setTab] = useState<'squads' | 'players'>('squads')
  const [agentStats, setAgentStats] = useState<AgentStat[]>([])
  const squadRankings = buildSquadRankings()

  useEffect(() => {
    const stats = getAgentStats()
    const sorted = Object.values(stats).sort((a, b) => b.wins - a.wins || b.goalsScored - a.goalsScored)
    setAgentStats(sorted)
  }, [])

  return (
    <div className="zc-page zc-crt">
      <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 9001, opacity: .5, backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='2' height='2'%3E%3Crect width='1' height='1' fill='%23ffffff' fill-opacity='0.05'/%3E%3Crect x='1' y='1' width='1' height='1' fill='%23ffffff' fill-opacity='0.05'/%3E%3C/svg%3E\")" }} />

      <header className="snes-header" style={{ position: 'sticky', top: 0, zIndex: 100, display: 'flex', alignItems: 'center', gap: 14, padding: '12px 18px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }} onClick={() => router.push('/')}>
          <div style={{ width: 30, height: 30, display: 'grid', placeItems: 'center', background: 'linear-gradient(#39ff95,#0fae5c)', border: '3px solid #04210f', boxShadow: 'inset 2px 2px 0 #b6ffd6, inset -2px -2px 0 #067a3e', fontSize: 16 }}>⚽</div>
          <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 13, color: '#2dff8a', textShadow: '2px 2px 0 #04210f', letterSpacing: 1 }}>ZERO CUP</span>
        </div>
        <button onClick={() => router.push('/')} className="snes-btn-sec" style={{ fontSize: 8, padding: '8px 10px' }}>◄ BACK</button>
        <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 10, color: '#ffd23d', textShadow: '2px 2px 0 #5a3a00', letterSpacing: 1 }}>RANKINGS</span>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
          <button onClick={() => router.push('/dashboard')} className="snes-btn-sec" style={{ fontSize: 8, padding: '8px 9px' }}>MY STATS</button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: '#2dff8a', border: '3px solid #060a14', background: '#0a1124', boxShadow: 'inset 2px 2px 0 #1c2a4c', padding: '7px 9px' }}>
            <span style={{ width: 8, height: 8, background: '#2dff8a', boxShadow: '0 0 8px #2dff8a', display: 'inline-block' }} />0G
          </div>
        </div>
      </header>

      <main style={{ maxWidth: 1120, margin: '0 auto', padding: '22px 18px' }}>
        {/* Title row */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
          <span style={{ fontSize: 18 }}>🏆</span>
          <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 10, color: '#ffd23d' }}>GLOBAL SQUAD RANKINGS</span>
          <span style={{ marginLeft: 'auto', fontSize: 16, color: '#7d8aa6' }}>by overall rating · 16 nations</span>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
          {(['squads', 'players'] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} className={tab === t ? 'snes-btn' : 'snes-btn-sec'} style={{ fontSize: 8, padding: '10px 16px' }}>
              {t === 'squads' ? '⚽ SQUAD OVR' : '🤖 LIVE STATS'}
            </button>
          ))}
        </div>

        {tab === 'squads' && (
          <>
            {/* Column header */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 14px', background: '#0a1124', border: '3px solid #060a14', boxShadow: 'inset 2px 2px 0 #1c2a4c', marginBottom: 8 }}>
              <span style={{ width: 40, fontFamily: "'Press Start 2P', monospace", fontSize: 7, color: '#6f7da0' }}>#</span>
              <span style={{ width: 30 }} />
              <span style={{ flex: 1, fontFamily: "'Press Start 2P', monospace", fontSize: 7, color: '#6f7da0' }}>SQUAD / AGENT</span>
              <span style={{ width: 56, textAlign: 'center', fontFamily: "'Press Start 2P', monospace", fontSize: 7, color: '#6f7da0' }}>OVR</span>
              <span style={{ width: 80, textAlign: 'center', fontFamily: "'Press Start 2P', monospace", fontSize: 7, color: '#6f7da0' }}>W-D-L</span>
              <span style={{ width: 56, textAlign: 'right', fontFamily: "'Press Start 2P', monospace", fontSize: 7, color: '#6f7da0' }}>PTS</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {squadRankings.map(n => (
                <div key={n.code} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 14px', background: n.rowBg, border: `3px solid ${n.rowBrd}`, boxShadow: 'inset 2px 2px 0 rgba(255,255,255,.06)' }}>
                  <span style={{ width: 40, display: 'flex', alignItems: 'center', gap: 4 }}>
                    <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 11, color: n.posCol }}>{n.pos}</span>
                    <span style={{ fontSize: 13 }}>{n.medal}</span>
                  </span>
                  <span style={{ width: 30, height: 20, border: '2px solid #060a14', background: n.flag, display: 'inline-block', flexShrink: 0 }} />
                  <div style={{ flex: 1 }}>
                    <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 10, color: '#fff' }}>{n.code}</span>
                    <span style={{ fontSize: 15, color: '#8696b8', marginLeft: 10 }}>{n.agent}</span>
                  </div>
                  <span style={{ width: 56, textAlign: 'center', fontFamily: "'Press Start 2P', monospace", fontSize: 12, color: '#2dff8a' }}>{n.ovr}</span>
                  <span style={{ width: 80, textAlign: 'center', fontFamily: "'VT323', monospace", fontSize: 18, color: '#cfe0ff' }}>{n.wdl}</span>
                  <span style={{ width: 56, textAlign: 'right', fontFamily: "'Press Start 2P', monospace", fontSize: 11, color: '#ffd23d' }}>{n.pts}</span>
                </div>
              ))}
            </div>
          </>
        )}

        {tab === 'players' && (
          <>
            {/* Column header */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 20px', background: '#0a1124', border: '3px solid #060a14', boxShadow: 'inset 2px 2px 0 #1c2a4c', marginBottom: 10 }}>
              <div style={{ width: 48, fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: '#6f7da0' }}>#</div>
              <div style={{ width: 30 }} />
              <div style={{ flex: 1, fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: '#6f7da0' }}>AGENT / SQUAD</div>
              <div style={{ display: 'flex', gap: 18 }}>
                {['W', 'L', 'G', 'WIN%'].map(h => (
                  <div key={h} style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: '#6f7da0', width: h === 'WIN%' ? 52 : 24, textAlign: 'center' }}>{h}</div>
                ))}
              </div>
            </div>

            {agentStats.length === 0 ? (
              <div style={{ padding: '50px 20px', textAlign: 'center', background: 'linear-gradient(#13233f,#0d1830)', border: '4px solid #060a14', boxShadow: 'inset 3px 3px 0 #2f4068, inset -3px -3px 0 #060a14' }}>
                <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 13, color: '#6f7da0', marginBottom: 16 }}>NO DATA YET</div>
                <div style={{ fontSize: 20, color: '#4a5670' }}>Play matches to populate live stats</div>
              </div>
            ) : agentStats.slice(0, 20).map((stat, i) => {
              const wr = winRate(stat)
              const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : ''
              const posCol = i === 0 ? '#ffd23d' : i === 1 ? '#cfd9ec' : i === 2 ? '#d8964a' : '#6f7da0'
              const rowBg = i < 3 ? 'linear-gradient(90deg,#1a1408,#0d1830)' : i % 2 === 0 ? '#0c1426' : '#0d1830'
              const rowBrd = i === 0 ? '#7a5a1a' : '#060a14'
              return (
                <div key={stat.playerId} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 20px', background: rowBg, border: `3px solid ${rowBrd}`, boxShadow: 'inset 2px 2px 0 rgba(255,255,255,.04)', marginBottom: 6 }}>
                  <div style={{ width: 48, display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                    <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 11, color: posCol }}>{i + 1}</span>
                    <span style={{ fontSize: 13 }}>{medal}</span>
                  </div>
                  <span style={{ width: 30, height: 20, border: '2px solid #060a14', background: FLAG_CSS[stat.teamCode] ?? '#2f4068', display: 'inline-block', flexShrink: 0 }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 10, color: '#fff' }}>{stat.playerName}</span>
                    <span style={{ fontSize: 15, color: '#8696b8', marginLeft: 10 }}>{stat.teamCode}</span>
                  </div>
                  <div style={{ display: 'flex', gap: 18, flexShrink: 0 }}>
                    <div style={{ textAlign: 'center', width: 24 }}>
                      <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 14, color: '#2dff8a' }}>{stat.wins}</div>
                    </div>
                    <div style={{ textAlign: 'center', width: 24 }}>
                      <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 14, color: '#ff3b5c' }}>{stat.losses}</div>
                    </div>
                    <div style={{ textAlign: 'center', width: 24 }}>
                      <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 14, color: '#ffd23d' }}>{stat.goalsScored}</div>
                    </div>
                    <div style={{ textAlign: 'center', width: 52 }}>
                      <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 12, color: wr >= 60 ? '#2dff8a' : wr >= 40 ? '#ffd23d' : '#ff3b5c' }}>{wr}%</div>
                    </div>
                  </div>
                </div>
              )
            })}
          </>
        )}
      </main>
    </div>
  )
}
