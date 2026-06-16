'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAccount } from '@/contexts/AccountContext'
import { getHistory, MatchHistoryEntry } from '@/lib/account'

function timeAgo(ts: number): string {
  const s = Math.floor((Date.now() - ts) / 1000)
  if (s < 60) return 'just now'
  const m = Math.floor(s / 60); if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60); if (h < 24) return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}

export default function DashboardPage() {
  const router = useRouter()
  const { account } = useAccount()
  const [history, setHistory] = useState<MatchHistoryEntry[]>([])
  useEffect(() => { setHistory(getHistory()) }, [])

  const wr = account && account.matchCount > 0 ? Math.round((account.wins / account.matchCount) * 100) : 0
  const xp = account ? Math.min(999, account.matchCount * 71 + account.wins * 42) : 0
  const lv = Math.max(1, Math.floor(xp / 140) + 1)
  const xpInLevel = xp % 140
  const xpPct = Math.round(xpInLevel / 140 * 100)

  return (
    <div className="zc-page zc-crt">
      <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 9001, opacity: .5, backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='2' height='2'%3E%3Crect width='1' height='1' fill='%23ffffff' fill-opacity='0.05'/%3E%3Crect x='1' y='1' width='1' height='1' fill='%23ffffff' fill-opacity='0.05'/%3E%3C/svg%3E\")" }} />

      <header className="snes-header" style={{ position: 'sticky', top: 0, zIndex: 100, display: 'flex', alignItems: 'center', gap: 14, padding: '12px 18px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }} onClick={() => router.push('/')}>
          <div style={{ width: 30, height: 30, display: 'grid', placeItems: 'center', background: 'linear-gradient(#39ff95,#0fae5c)', border: '3px solid #04210f', boxShadow: 'inset 2px 2px 0 #b6ffd6, inset -2px -2px 0 #067a3e', fontSize: 16 }}>⚽</div>
          <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 13, color: '#2dff8a', textShadow: '2px 2px 0 #04210f', letterSpacing: 1 }}>ZERO CUP</span>
        </div>
        <button onClick={() => router.push('/')} className="snes-btn-sec" style={{ fontSize: 8, padding: '8px 10px' }}>◄ BACK</button>
        <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 10, color: '#ffd23d', textShadow: '2px 2px 0 #5a3a00', letterSpacing: 1 }}>MY STATS</span>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
          <button onClick={() => router.push('/leaderboard')} className="snes-btn-sec" style={{ fontSize: 8, padding: '8px 9px' }}>RANKINGS</button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: '#2dff8a', border: '3px solid #060a14', background: '#0a1124', boxShadow: 'inset 2px 2px 0 #1c2a4c', padding: '7px 9px' }}>
            <span style={{ width: 8, height: 8, background: '#2dff8a', boxShadow: '0 0 8px #2dff8a', display: 'inline-block' }} />0G
          </div>
        </div>
      </header>

      <main style={{ maxWidth: 1120, margin: '0 auto', padding: '22px 18px' }}>
        {!account ? (
          <div style={{ padding: 40, textAlign: 'center', background: 'linear-gradient(#13233f,#0d1830)', border: '4px solid #060a14', boxShadow: 'inset 3px 3px 0 #2f4068, inset -3px -3px 0 #060a14' }}>
            <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 14, color: '#6f7da0', marginBottom: 20 }}>NO ACCOUNT YET</div>
            <button onClick={() => router.push('/offline')} className="snes-btn" style={{ fontSize: 11, padding: '16px 28px' }}>← REGISTER TO PLAY</button>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: 16, alignItems: 'start' }}>
            {/* Left: profile card */}
            <div style={{ padding: 18, background: 'linear-gradient(#13233f,#0d1830)', border: '4px solid #060a14', boxShadow: 'inset 3px 3px 0 #2f4068, inset -3px -3px 0 #060a14, 0 6px 0 #04130a', textAlign: 'center' }}>
              <div style={{ width: 72, height: 72, margin: '0 auto 12px', display: 'grid', placeItems: 'center', fontSize: 34, background: 'linear-gradient(#39ff95,#0fae5c)', border: '4px solid #04210f', boxShadow: 'inset 3px 3px 0 #b6ffd6, inset -3px -3px 0 #067a3e' }}>🕹</div>
              <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 14, color: '#fff', textShadow: '2px 2px 0 #04210f' }}>{account.name}</div>
              <div style={{ fontSize: 17, color: '#9fb0d0', marginTop: 6 }}>spectator · since 2026</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '16px 0 6px' }}>
                <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: '#ffd23d' }}>LV {lv}</span>
                <div style={{ flex: 1, height: 12, background: '#0a1124', border: '2px solid #060a14' }}>
                  <div style={{ height: '100%', width: `${xpPct}%`, background: 'linear-gradient(#ffe169,#e0a32a)' }} />
                </div>
                <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7, color: '#6f7da0' }}>{xpInLevel}/140 XP</span>
              </div>
              {account.matchCount > 0 && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 16, padding: 10, background: '#0a1124', border: '3px solid #060a14', boxShadow: 'inset 2px 2px 0 #1c2a4c' }}>
                  <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7, color: '#6f7da0' }}>MATCHES</span>
                  <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 10, color: '#2dff8a' }}>{account.matchCount}</span>
                </div>
              )}
            </div>

            {/* Right: stats + achievements */}
            <div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
                {[
                  { label: 'matches watched', value: account.matchCount, color: '#2dff8a' },
                  { label: 'win rate', value: `${wr}%`, color: '#3ad8ff' },
                  { label: 'wins', value: account.wins, color: '#ffd23d' },
                  { label: 'goal diff', value: `${(account.goalsScored ?? 0) - (account.goalsConceded ?? 0) >= 0 ? '+' : ''}${(account.goalsScored ?? 0) - (account.goalsConceded ?? 0)}`, color: '#c9a6ff' },
                ].map(({ label, value, color }) => (
                  <div key={label} style={{ padding: 16, background: '#0c1426', border: '3px solid #060a14', boxShadow: 'inset 2px 2px 0 #1c2a4c' }}>
                    <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 24, color }}>{value}</div>
                    <div style={{ fontSize: 16, color: '#8696b8', marginTop: 6 }}>{label}</div>
                  </div>
                ))}
              </div>

              <div style={{ padding: 16, background: 'linear-gradient(#13233f,#0d1830)', border: '4px solid #060a14', boxShadow: 'inset 3px 3px 0 #2f4068, inset -3px -3px 0 #060a14' }}>
                <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 9, color: '#ffd23d', marginBottom: 14 }}>★ ACHIEVEMENTS</div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ width: 44, height: 44, margin: '0 auto 6px', display: 'grid', placeItems: 'center', fontSize: 20, background: 'linear-gradient(#2a2010,#1a1408)', border: '3px solid #7a5a1a', boxShadow: 'inset 2px 2px 0 #b89a3a' }}>🏆</div>
                    <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 6, color: '#b89a3a' }}>FIRST CUP</div>
                  </div>
                  <div style={{ textAlign: 'center', opacity: account.wins >= 5 ? 1 : 0.4 }}>
                    <div style={{ width: 44, height: 44, margin: '0 auto 6px', display: 'grid', placeItems: 'center', fontSize: 20, background: 'linear-gradient(#0f3322,#0c2218)', border: '3px solid #1f6b42', boxShadow: 'inset 2px 2px 0 #2dff8a' }}>🎯</div>
                    <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 6, color: '#2dff8a' }}>SHARP EYE</div>
                  </div>
                  <div style={{ textAlign: 'center', opacity: account.matchCount >= 10 ? 1 : 0.4 }}>
                    <div style={{ width: 44, height: 44, margin: '0 auto 6px', display: 'grid', placeItems: 'center', fontSize: 20, background: 'linear-gradient(#101e3a,#0c1628)', border: '3px solid #1c7fb8', boxShadow: 'inset 2px 2px 0 #3ad8ff' }}>📡</div>
                    <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 6, color: '#3ad8ff' }}>100 LIVE</div>
                  </div>
                  <div style={{ textAlign: 'center', opacity: .4 }}>
                    <div style={{ width: 44, height: 44, margin: '0 auto 6px', display: 'grid', placeItems: 'center', fontSize: 20, background: '#0a1124', border: '3px solid #2f4068' }}>🔒</div>
                    <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 6, color: '#6f7da0' }}>LOCKED</div>
                  </div>
                </div>
              </div>

              {/* Match history */}
              {history.length > 0 && (
                <div style={{ marginTop: 14 }}>
                  <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 9, color: '#6f7da0', marginBottom: 10, letterSpacing: 2 }}>MATCH HISTORY</div>
                  <div style={{ background: 'linear-gradient(#13233f,#0d1830)', border: '4px solid #060a14', boxShadow: 'inset 3px 3px 0 #2f4068, inset -3px -3px 0 #060a14', overflow: 'hidden' }}>
                    {history.slice(0, 6).map((e, i) => (
                      <div key={e.id + i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 16px', borderBottom: i < 5 ? '2px solid #060a14' : 'none', background: i % 2 === 0 ? '#0c1426' : '#0d1830' }}>
                        <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 10, width: 30, height: 30, display: 'flex', alignItems: 'center', justifyContent: 'center', background: e.won ? 'rgba(45,255,138,0.15)' : 'rgba(255,59,92,0.15)', border: `2px solid ${e.won ? '#2dff8a' : '#ff3b5c'}`, color: e.won ? '#2dff8a' : '#ff3b5c', flexShrink: 0 }}>{e.won ? 'W' : 'L'}</div>
                        <span style={{ fontSize: 22, flexShrink: 0 }}>{e.myFlag}</span>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 10, color: '#d8e4f5' }}>{e.myPlayer}</div>
                          <div style={{ fontSize: 16, color: '#6f7da0', marginTop: 2 }}>vs {e.oppPlayer}</div>
                        </div>
                        <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 14, color: e.won ? '#2dff8a' : '#ff3b5c', flexShrink: 0 }}>{e.myScore}–{e.oppScore}</div>
                        <span style={{ fontSize: 22, flexShrink: 0 }}>{e.oppFlag}</span>
                        <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7, color: '#6f7da0', flexShrink: 0 }}>{timeAgo(e.date)}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', gap: 12, marginTop: 14 }}>
                <button onClick={() => router.push('/leaderboard')} className="snes-btn-sec" style={{ fontSize: 10, padding: '12px 22px' }}>🏆 RANKINGS</button>
                <button onClick={() => router.push('/offline')} className="snes-btn" style={{ fontSize: 10 }}>⚽ NEW MATCH</button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
