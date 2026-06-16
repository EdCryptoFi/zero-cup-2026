'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { useAccount } from '@/contexts/AccountContext'
import { getHistory, MatchHistoryEntry } from '@/lib/account'

function timeAgo(ts: number): string {
  const s = Math.floor((Date.now() - ts) / 1000)
  if (s < 60) return 'just now'
  const m = Math.floor(s / 60); if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60); if (h < 24) return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}

function StatCard({ label, value, color }: { label: string; value: string | number; color: string }) {
  return (
    <div className="glass-card p-4 text-center">
      <div className="pixel-text text-[7px] text-white/30 mb-2 tracking-widest">{label}</div>
      <div className="pixel-text text-2xl font-bold" style={{ color, textShadow: `0 0 14px ${color}44` }}>{value}</div>
    </div>
  )
}

function HistoryRow({ e, i }: { e: MatchHistoryEntry; i: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}
      className="flex items-center gap-3 px-4 py-3 border-b border-white/5"
    >
      <div
        className="pixel-text text-[9px] w-7 h-7 rounded flex items-center justify-center flex-shrink-0"
        style={{
          background: e.won ? 'rgba(52,211,153,0.15)' : 'rgba(239,83,80,0.15)',
          border: `1px solid ${e.won ? '#34d399' : '#ef5350'}`, color: e.won ? '#34d399' : '#ef5350',
        }}
      >
        {e.won ? 'W' : 'L'}
      </div>
      <span className="text-lg flex-shrink-0">{e.myFlag}</span>
      <div className="flex-1 min-w-0">
        <div className="pixel-text text-[9px] text-white truncate">{e.myPlayer}</div>
        <div className="pixel-text text-[7px] text-white/30">vs {e.oppPlayer} · {e.oppTeam}</div>
      </div>
      <div className="pixel-text text-[13px] font-bold flex-shrink-0" style={{ color: e.won ? '#34d399' : '#ef5350' }}>
        {e.myScore}–{e.oppScore}
      </div>
      <span className="text-lg flex-shrink-0">{e.oppFlag}</span>
      <div className="pixel-text text-[7px] text-white/20 w-16 text-right flex-shrink-0">{timeAgo(e.date)}</div>
    </motion.div>
  )
}

export default function DashboardPage() {
  const router = useRouter()
  const { account } = useAccount()
  const [history, setHistory] = useState<MatchHistoryEntry[]>([])
  useEffect(() => { setHistory(getHistory()) }, [])

  const wr = account && account.matchCount > 0 ? Math.round((account.wins / account.matchCount) * 100) : 0
  const gd = account ? account.goalsScored - account.goalsConceded : 0
  const form = history.slice(0, 5)

  return (
    <main className="min-h-screen relative scanlines">
      <div className="fixed inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse at 50% 0%, rgba(0,245,255,0.05) 0%, transparent 60%)' }} />
      <div className="relative z-10 max-w-2xl mx-auto px-4 py-8">
        <button onClick={() => router.push('/')} className="pixel-text text-[8px] text-white/30 hover:text-white/60 mb-6 block">← HOME</button>

        <div className="pixel-text text-[8px] text-arena-cyan/40 tracking-[0.4em] mb-2">ZERO CUP 2026</div>
        <h1 className="pixel-text text-3xl text-arena-gold glow-gold mb-8">MY DASHBOARD</h1>

        {!account ? (
          <div className="glass-card p-8 text-center">
            <div className="pixel-text text-[9px] text-white/30 mb-4">NO ACCOUNT YET</div>
            <button onClick={() => router.push('/offline')} className="btn-primary pixel-text text-[8px]">← REGISTER TO PLAY</button>
          </div>
        ) : (
          <>
            {/* Profile + form */}
            <div className="glass-card p-5 mb-5 flex items-center gap-4">
              <div className="pixel-text text-2xl w-14 h-14 rounded flex items-center justify-center font-bold flex-shrink-0"
                style={{ background: 'rgba(0,245,255,0.1)', border: '2px solid #00f5ff', color: '#00f5ff' }}>
                {account.name[0]}
              </div>
              <div className="flex-1">
                <div className="pixel-text text-[14px] text-white font-bold">{account.name}</div>
                <div className="pixel-text text-[7px] text-white/30 mt-1">{account.matchCount} MATCHES PLAYED</div>
              </div>
              <div className="text-right">
                <div className="pixel-text text-[7px] text-white/30 mb-1.5 tracking-widest">FORM</div>
                <div className="flex gap-1 justify-end">
                  {form.length === 0 ? <span className="pixel-text text-[8px] text-white/20">—</span> :
                    form.map((e, i) => (
                      <span key={i} className="pixel-text text-[8px] w-4 h-4 rounded-sm flex items-center justify-center"
                        style={{ background: e.won ? '#34d39933' : '#ef535033', color: e.won ? '#34d399' : '#ef5350', border: `1px solid ${e.won ? '#34d399' : '#ef5350'}` }}>
                        {e.won ? 'W' : 'L'}
                      </span>
                    ))}
                </div>
              </div>
            </div>

            {/* Coins / season banner */}
            <div className="glass-card p-5 mb-5 flex items-center justify-between" style={{ border: '1px solid rgba(255,215,0,0.25)' }}>
              <div className="flex items-center gap-3">
                <span className="text-3xl">🪙</span>
                <div>
                  <div className="pixel-text text-2xl text-arena-gold" style={{ textShadow: '0 0 14px rgba(255,215,0,0.3)' }}>{(account.coins ?? 0).toLocaleString()}</div>
                  <div className="pixel-text text-[7px] text-white/30 mt-1">ZC COINS</div>
                </div>
              </div>
              <div className="flex gap-6 text-right">
                <div>
                  <div className="pixel-text text-[14px] text-arena-cyan">{(account.seasonPoints ?? 0).toLocaleString()}</div>
                  <div className="pixel-text text-[7px] text-white/30 mt-1">SEASON 1 PTS</div>
                </div>
                <div>
                  <div className="pixel-text text-[14px]" style={{ color: '#34d399' }}>🔥 {account.bestStreak ?? 0}</div>
                  <div className="pixel-text text-[7px] text-white/30 mt-1">BEST STREAK</div>
                </div>
              </div>
            </div>

            {/* Stat grid */}
            <div className="grid grid-cols-4 gap-3 mb-6">
              <StatCard label="WINS" value={account.wins} color="#34d399" />
              <StatCard label="LOSSES" value={account.losses} color="#ef5350" />
              <StatCard label="WIN %" value={`${wr}%`} color={wr >= 50 ? '#34d399' : '#ffd000'} />
              <StatCard label="GOAL DIFF" value={`${gd > 0 ? '+' : ''}${gd}`} color={gd >= 0 ? '#FFD700' : '#ef5350'} />
            </div>

            {/* History */}
            <div className="pixel-text text-[8px] text-white/40 tracking-widest mb-3">MATCH HISTORY</div>
            <div className="glass-card overflow-hidden">
              {history.length === 0 ? (
                <div className="px-4 py-10 text-center">
                  <div className="pixel-text text-[9px] text-white/20 mb-2">NO MATCHES YET</div>
                  <button onClick={() => router.push('/offline')} className="btn-gold pixel-text text-[8px]" style={{ width: 'auto', padding: '10px 20px' }}>⚽ PLAY YOUR FIRST MATCH</button>
                </div>
              ) : history.map((e, i) => <HistoryRow key={e.id + i} e={e} i={i} />)}
            </div>

            <div className="flex gap-3 justify-center mt-6">
              <button onClick={() => router.push('/leaderboard')} className="pixel-text text-[8px] px-4 py-2.5 rounded"
                style={{ background: 'rgba(255,215,0,0.06)', border: '1px solid rgba(255,215,0,0.2)', color: '#fbbf24' }}>🏆 RANKINGS</button>
              <button onClick={() => router.push('/offline')} className="btn-gold pixel-text text-[8px]" style={{ width: 'auto', padding: '10px 20px' }}>⚽ NEW MATCH</button>
            </div>
          </>
        )}
      </div>
    </main>
  )
}
