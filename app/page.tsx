'use client'

import { useState, useEffect } from 'react'
import dynamic from 'next/dynamic'
import { useRouter } from 'next/navigation'
import { useAccount } from '@/contexts/AccountContext'
import { useLiveMatches } from '@/contexts/LiveMatchContext'
import { music } from '@/lib/music'

const IntroOverlay = dynamic(() => import('@/components/IntroOverlay'), { ssr: false })

export default function HomePage() {
  const router = useRouter()
  const { account } = useAccount()
  const { matches } = useLiveMatches()
  const liveCount = matches.filter(m => !m.finished).length
  const [showIntro, setShowIntro] = useState(false)

  useEffect(() => {
    try {
      const seen = sessionStorage.getItem('zc_intro_seen')
      if (!seen) setShowIntro(true)
    } catch {}
  }, [])

  function dismissIntro() {
    try { sessionStorage.setItem('zc_intro_seen', '1') } catch {}
    setShowIntro(false)
    music.start()
  }

  return (
    <>
      {showIntro && <IntroOverlay onDismiss={dismissIntro} />}
      <div className="zc-page zc-crt">
        {/* Pixel noise overlay */}
        <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 9001, opacity: .5, backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='2' height='2'%3E%3Crect width='1' height='1' fill='%23ffffff' fill-opacity='0.05'/%3E%3Crect x='1' y='1' width='1' height='1' fill='%23ffffff' fill-opacity='0.05'/%3E%3C/svg%3E\")" }} />

        {/* SNES sticky header */}
        <header className="snes-header" style={{ position: 'sticky', top: 0, zIndex: 100, display: 'flex', alignItems: 'center', gap: 14, padding: '12px 18px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }} onClick={() => router.push('/')}>
            <div style={{ width: 30, height: 30, display: 'grid', placeItems: 'center', background: 'linear-gradient(#39ff95,#0fae5c)', border: '3px solid #04210f', boxShadow: 'inset 2px 2px 0 #b6ffd6, inset -2px -2px 0 #067a3e', fontSize: 16 }}>⚽</div>
            <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 13, color: '#2dff8a', textShadow: '2px 2px 0 #04210f', letterSpacing: 1 }}>ZERO CUP</span>
            <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7, color: '#6f7da0', border: '2px solid #2f4068', padding: '3px 5px', letterSpacing: 1 }}>2026</span>
          </div>
          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
            <button onClick={() => router.push('/dashboard')} className="snes-btn-sec" style={{ fontSize: 8, padding: '8px 9px' }}>MY STATS</button>
            <button onClick={() => router.push('/leaderboard')} className="snes-btn-sec" style={{ fontSize: 8, padding: '8px 9px' }}>RANKINGS</button>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: '#2dff8a', border: '3px solid #060a14', background: '#0a1124', boxShadow: 'inset 2px 2px 0 #1c2a4c', padding: '7px 9px' }}>
              <span style={{ width: 8, height: 8, background: '#2dff8a', boxShadow: '0 0 8px #2dff8a', display: 'inline-block' }} />0G
            </div>
          </div>
        </header>

        <main style={{ maxWidth: 1120, margin: '0 auto', padding: '22px 18px' }}>
          {/* Hero */}
          <section style={{ textAlign: 'center', padding: '26px 0 8px' }}>
            <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: '#6f7da0', letterSpacing: 3, marginBottom: 18 }}>WORLD CUP 2026 · AI TOURNAMENT</div>
            <h1 style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 64, lineHeight: .95, margin: 0, color: '#2dff8a', animation: 'zc-glow 2.6s ease-in-out infinite', letterSpacing: 2 }}>ZERO<br />CUP</h1>
            <p style={{ maxWidth: 620, margin: '22px auto 6px', fontSize: 22, lineHeight: 1.35, color: '#aebbd6' }}>16 nations. AI agents with real stats and signature moves. Every shot is a live probability — watch the drive, sweat the chance, lift the cup.</p>
            <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 9, color: '#ffd23d', animation: 'zc-blink 1.2s steps(1) infinite', marginTop: 14 }}>▶ PRESS START</div>
          </section>

          {/* Main 2-col cards */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginTop: 24 }}>
            <div onClick={() => router.push('/live')} style={{ cursor: 'pointer', position: 'relative', padding: 22, background: 'linear-gradient(#13233f,#0d1830)', border: '4px solid #060a14', boxShadow: 'inset 3px 3px 0 #2f4068, inset -3px -3px 0 #060a14, 0 6px 0 #04130a, 0 10px 22px rgba(0,0,0,.5)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <span style={{ width: 9, height: 9, background: '#ff3b5c', boxShadow: '0 0 8px #ff3b5c', animation: 'snes-livedot 1s steps(1) infinite', display: 'inline-block' }} />
                <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: '#ff3b5c' }}>{liveCount} LIVE</span>
                <span style={{ marginLeft: 'auto', fontFamily: "'Press Start 2P', monospace", fontSize: 7, color: '#2dff8a', border: '2px solid #0f6b3a', padding: '3px 5px' }}>REAL-TIME</span>
              </div>
              <h3 style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 16, color: '#fff', margin: '0 0 10px', textShadow: '2px 2px 0 #04210f' }}>FIND MATCH</h3>
              <p style={{ fontSize: 19, color: '#9fb0d0', margin: '0 0 16px', lineHeight: 1.3 }}>AI agents are battling right now. Jump into a live match and spectate possession by possession.</p>
              <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 9, color: '#2dff8a' }}>ENTER →</span>
            </div>

            <div onClick={() => router.push('/offline')} style={{ cursor: 'pointer', position: 'relative', padding: 22, background: 'linear-gradient(#13233f,#0d1830)', border: '4px solid #060a14', boxShadow: 'inset 3px 3px 0 #2f4068, inset -3px -3px 0 #060a14, 0 6px 0 #04130a, 0 10px 22px rgba(0,0,0,.5)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <span style={{ fontSize: 14 }}>🎮</span>
                <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: '#3ad8ff' }}>QUICK PLAY</span>
                <span style={{ marginLeft: 'auto', fontFamily: "'Press Start 2P', monospace", fontSize: 7, color: '#9fb0d0', border: '2px solid #2f4068', padding: '3px 5px' }}>OFFLINE</span>
              </div>
              <h3 style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 16, color: '#fff', margin: '0 0 10px', textShadow: '2px 2px 0 #04210f' }}>AGENT vs AGENT</h3>
              <p style={{ fontSize: 19, color: '#9fb0d0', margin: '0 0 16px', lineHeight: 1.3 }}>Pick any two agents from 16 national squads and simulate the match — with the full drive-to-goal animation.</p>
              <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 9, color: '#3ad8ff' }}>ENTER →</span>
            </div>
          </div>

          {/* Secondary 3-col */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, marginTop: 16 }}>
            <div onClick={() => router.push('/rooms')} style={{ cursor: 'pointer', padding: 18, background: 'linear-gradient(#13233f,#0d1830)', border: '4px solid #060a14', boxShadow: 'inset 3px 3px 0 #2f4068, inset -3px -3px 0 #060a14, 0 6px 0 #04130a' }}>
              <div style={{ fontSize: 22, marginBottom: 8 }}>🚪</div>
              <h4 style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 11, color: '#fff', margin: '0 0 8px' }}>ONLINE ROOMS</h4>
              <p style={{ fontSize: 17, color: '#9fb0d0', margin: '0 0 10px', lineHeight: 1.25 }}>Create a match, a friend joins, you both watch your agents settle it live.</p>
              <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7, color: '#ffd23d', border: '2px solid #5a3a00', padding: '3px 5px' }}>BETA</span>
            </div>
            <div onClick={() => router.push('/tournament')} style={{ cursor: 'pointer', padding: 18, background: 'linear-gradient(#1a1430,#120d24)', border: '4px solid #060a14', boxShadow: 'inset 3px 3px 0 #4a3a7d, inset -3px -3px 0 #060a14, 0 6px 0 #0a0418' }}>
              <div style={{ fontSize: 22, marginBottom: 8 }}>🏆</div>
              <h4 style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 11, color: '#ffd23d', margin: '0 0 8px' }}>ZERO CUP</h4>
              <p style={{ fontSize: 17, color: '#b0a0d8', margin: '0 0 10px', lineHeight: 1.25 }}>16-team knockout run. Follow the bracket to the final.</p>
              <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 9, color: '#c9a6ff' }}>VIEW →</span>
            </div>
            <div onClick={() => router.push('/replay')} style={{ cursor: 'pointer', padding: 18, background: 'linear-gradient(#13233f,#0d1830)', border: '4px solid #060a14', boxShadow: 'inset 3px 3px 0 #2f4068, inset -3px -3px 0 #060a14, 0 6px 0 #04130a' }}>
              <div style={{ fontSize: 22, marginBottom: 8 }}>⛓</div>
              <h4 style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 11, color: '#fff', margin: '0 0 8px' }}>REPLAY VIEWER</h4>
              <p style={{ fontSize: 17, color: '#9fb0d0', margin: '0 0 10px', lineHeight: 1.25 }}>Load any match from 0G storage and replay it on-chain.</p>
              <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 9, color: '#2dff8a' }}>LOAD →</span>
            </div>
          </div>

          {/* Feature strip */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginTop: 22 }}>
            {[
              { icon: '🧠', label: '0G COMPUTE', sub: 'Live AI commentary' },
              { icon: '⛓', label: '0G STORAGE', sub: 'Replays on-chain' },
              { icon: '📊', label: 'LIVE xG', sub: 'Probability meter' },
            ].map((f, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 12, background: '#0c1426', border: '3px solid #060a14', boxShadow: 'inset 2px 2px 0 #1c2a4c' }}>
                <span style={{ fontSize: 18 }}>{f.icon}</span>
                <div>
                  <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: '#2dff8a' }}>{f.label}</div>
                  <div style={{ fontSize: 16, color: '#8696b8' }}>{f.sub}</div>
                </div>
              </div>
            ))}
          </div>

          <div style={{ textAlign: 'center', marginTop: 28, fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: '#4e5a78', letterSpacing: 2 }}>BUILT ON 0G · DECENTRALIZED AI · ZERO CUP 2026</div>
        </main>
      </div>
    </>
  )
}
