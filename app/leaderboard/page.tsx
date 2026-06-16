'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { AgentStat, getAgentStats } from '@/lib/account'
import { useAccount } from '@/contexts/AccountContext'
import { TEAMS } from '@/lib/players-data'

function winRate(s: { wins: number; matchCount: number }) {
  if (s.matchCount === 0) return 0
  return Math.round((s.wins / s.matchCount) * 100)
}

function RankBadge({ rank }: { rank: number }) {
  const color = rank === 1 ? '#FFD700' : rank === 2 ? '#C0C0C0' : rank === 3 ? '#CD7F32' : '#ffffff33'
  const label = rank <= 3 ? ['', '🥇', '🥈', '🥉'][rank] : `#${rank}`
  return (
    <div className="pixel-text text-[9px] w-8 text-center flex-shrink-0" style={{ color }}>
      {label}
    </div>
  )
}

function AgentRow({ stat, rank }: { stat: AgentStat; rank: number }) {
  const team = TEAMS.find(t => t.code === stat.teamCode)
  const wr = winRate(stat)

  return (
    <motion.div
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: rank * 0.04 }}
      className="flex items-center gap-3 px-4 py-3 border-b border-white/5 hover:bg-white/3 transition-colors"
    >
      <RankBadge rank={rank} />
      <span className="text-xl flex-shrink-0">{team?.flag ?? '🌍'}</span>
      <div className="flex-1 min-w-0">
        <div className="pixel-text text-[10px] text-white truncate">{stat.playerName}</div>
        <div className="pixel-text text-[7px] text-white/30">{stat.teamCode}</div>
      </div>
      <div className="flex items-center gap-4 text-right flex-shrink-0">
        <div className="text-center">
          <div className="pixel-text text-[7px] text-white/25">W</div>
          <div className="pixel-text text-[10px] text-green-400">{stat.wins}</div>
        </div>
        <div className="text-center">
          <div className="pixel-text text-[7px] text-white/25">L</div>
          <div className="pixel-text text-[10px] text-red-400">{stat.losses}</div>
        </div>
        <div className="text-center">
          <div className="pixel-text text-[7px] text-white/25">G</div>
          <div className="pixel-text text-[10px] text-arena-gold">{stat.goalsScored}</div>
        </div>
        <div
          className="pixel-text text-[9px] w-12 text-right"
          style={{ color: wr >= 60 ? '#00ff88' : wr >= 40 ? '#ffdd00' : '#ff6666' }}
        >
          {wr}%
        </div>
      </div>
    </motion.div>
  )
}

export default function LeaderboardPage() {
  const router = useRouter()
  const { account } = useAccount()
  const [tab, setTab] = useState<'agents' | 'players'>('agents')
  const [agentStats, setAgentStats] = useState<AgentStat[]>([])

  useEffect(() => {
    const stats = getAgentStats()
    const sorted = Object.values(stats).sort((a, b) => b.wins - a.wins || b.goalsScored - a.goalsScored)
    setAgentStats(sorted)
  }, [])

  return (
    <main className="min-h-screen bg-arena-bg scanlines">
      <div className="max-w-2xl mx-auto px-4 py-8">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <button onClick={() => router.push('/')} className="pixel-text text-[8px] text-white/30 hover:text-white/60 mb-5 block">
            ← BACK
          </button>
          <div className="pixel-text text-[8px] text-arena-cyan/40 tracking-[0.4em] mb-2">ZERO CUP 2026</div>
          <h1 className="pixel-text text-3xl text-arena-gold glow-gold">LEADERBOARD</h1>
        </motion.div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          {(['agents', 'players'] as const).map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className="pixel-text text-[9px] px-4 py-2 rounded transition-all"
              style={{
                background: tab === t ? 'rgba(0,245,255,0.12)' : 'rgba(0,0,0,0.3)',
                border: tab === t ? '1px solid #00f5ff' : '1px solid rgba(255,255,255,0.08)',
                color: tab === t ? '#00f5ff' : 'rgba(255,255,255,0.3)',
              }}
            >
              {t === 'agents' ? '🤖 AGENTS' : '👤 PLAYERS'}
            </button>
          ))}
        </div>

        {/* Agents tab */}
        {tab === 'agents' && (
          <div className="glass-card overflow-hidden">
            {/* Header row */}
            <div className="flex items-center gap-3 px-4 py-2 bg-black/30 border-b border-white/08">
              <div className="w-8" />
              <div className="flex-1 pixel-text text-[7px] text-white/25 tracking-widest">AGENT</div>
              <div className="flex gap-4 pixel-text text-[7px] text-white/25 tracking-widest">
                <span className="w-6 text-center">W</span>
                <span className="w-6 text-center">L</span>
                <span className="w-6 text-center">G</span>
                <span className="w-12 text-right">WIN%</span>
              </div>
            </div>

            {agentStats.length === 0 ? (
              <div className="px-4 py-10 text-center">
                <div className="pixel-text text-[9px] text-white/20 mb-2">NO DATA YET</div>
                <div className="text-white/10 text-sm">Play matches or watch live to populate the leaderboard</div>
              </div>
            ) : (
              agentStats.slice(0, 20).map((s, i) => <AgentRow key={s.playerId} stat={s} rank={i + 1} />)
            )}
          </div>
        )}

        {/* Players tab */}
        {tab === 'players' && (
          <div className="glass-card overflow-hidden">
            {account ? (
              <div className="p-6">
                <div className="pixel-text text-[8px] text-white/30 mb-4 tracking-widest">YOUR STATS</div>
                <div className="flex items-center gap-4 mb-6">
                  <div
                    className="pixel-text text-2xl w-12 h-12 rounded flex items-center justify-center font-bold"
                    style={{ background: 'rgba(0,245,255,0.1)', border: '2px solid #00f5ff', color: '#00f5ff' }}
                  >
                    {account.name[0]}
                  </div>
                  <div>
                    <div className="pixel-text text-[13px] text-white font-bold">{account.name}</div>
                    <div className="pixel-text text-[7px] text-white/30">{account.matchCount} matches played</div>
                  </div>
                </div>
                <div className="grid grid-cols-4 gap-4 mb-4">
                  {[
                    { label: 'WINS', value: account.wins, color: '#00ff88' },
                    { label: 'LOSSES', value: account.losses, color: '#ff4444' },
                    { label: 'GOALS', value: account.goalsScored, color: '#FFD700' },
                    { label: 'WIN%', value: `${winRate(account)}%`, color: account.wins > account.losses ? '#00ff88' : '#ff6666' },
                  ].map(({ label, value, color }) => (
                    <div key={label} className="glass-card p-3 text-center">
                      <div className="pixel-text text-[7px] text-white/25 mb-1">{label}</div>
                      <div className="pixel-text text-[14px] font-bold" style={{ color }}>{value}</div>
                    </div>
                  ))}
                </div>
                <div className="pixel-text text-[8px] text-white/20 text-center">
                  Goals conceded: {account.goalsConceded} · GD: {account.goalsScored - account.goalsConceded > 0 ? '+' : ''}{account.goalsScored - account.goalsConceded}
                </div>
              </div>
            ) : (
              <div className="p-8 text-center">
                <div className="pixel-text text-[9px] text-white/20 mb-3">NO ACCOUNT YET</div>
                <button onClick={() => router.push('/offline')} className="btn-primary pixel-text text-[8px]">
                  ← GO TO LOBBY TO REGISTER
                </button>
              </div>
            )}
          </div>
        )}

        <div className="mt-8 text-center pixel-text text-[7px] text-white/10 tracking-widest">
          STATS STORED ON-DEVICE · POWERED BY 0G
        </div>
      </div>
    </main>
  )
}
