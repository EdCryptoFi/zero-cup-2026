'use client'

import { useState, useEffect } from 'react'
import dynamic from 'next/dynamic'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { useAccount } from '@/contexts/AccountContext'
import { useLiveMatches } from '@/contexts/LiveMatchContext'
import { music } from '@/lib/music'

const IntroOverlay = dynamic(() => import('@/components/IntroOverlay'), { ssr: false })

function ModeCard({
  onClick, accent, badge, title, subtitle, desc, icon, delay,
}: {
  onClick: () => void
  accent: string
  badge: React.ReactNode
  title: string
  subtitle: string
  desc: string
  icon: string
  delay: number
}) {
  return (
    <motion.button
      onClick={onClick}
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      whileHover={{ y: -4, scale: 1.015 }}
      whileTap={{ scale: 0.98 }}
      className="glass-card text-left p-8 relative overflow-hidden group"
      style={{ border: `2px solid ${accent}55`, boxShadow: `0 0 24px ${accent}18` }}
    >
      <div
        className="absolute -right-8 -top-8 w-40 h-40 rounded-full blur-2xl opacity-20 group-hover:opacity-40 transition-opacity"
        style={{ background: accent }}
      />
      <div className="flex items-center justify-between mb-5">
        <span className="text-6xl">{icon}</span>
        {badge}
      </div>
      <div className="pixel-text text-[9px] tracking-[0.3em] mb-3" style={{ color: `${accent}aa` }}>{subtitle}</div>
      <div className="pixel-text text-2xl mb-4" style={{ color: accent, textShadow: `0 0 14px ${accent}66` }}>{title}</div>
      <p className="text-white/50 text-base leading-relaxed mb-5">{desc}</p>
      <div className="pixel-text text-[10px] flex items-center gap-2" style={{ color: accent }}>
        ENTER <span className="group-hover:translate-x-1 transition-transform">→</span>
      </div>
    </motion.button>
  )
}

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
    music.start()   // start the looping soundtrack on entry to the menu
  }

  return (
    <>
    {showIntro && <IntroOverlay onDismiss={dismissIntro} />}
    <main className="min-h-screen relative overflow-hidden scanlines">
      {/* Grid + glow backdrop */}
      <div className="fixed inset-0 pointer-events-none" style={{
        backgroundImage: 'linear-gradient(rgba(0,245,255,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(0,245,255,0.025) 1px, transparent 1px)',
        backgroundSize: '56px 56px',
      }} />
      <div className="fixed inset-0 pointer-events-none" style={{
        background: 'radial-gradient(ellipse at 50% -10%, rgba(0,245,255,0.10) 0%, transparent 55%)',
      }} />

      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-2 flex-wrap mb-10 sm:mb-16">
          <div className="pixel-text text-[9px] tracking-[0.35em] text-white/30">POWERED BY 0G</div>
          <div className="flex items-center gap-2.5">
            {account && (
              <button
                onClick={() => router.push('/dashboard')}
                className="flex items-center gap-2 px-4 py-2 rounded"
                style={{ background: 'rgba(0,245,255,0.06)', border: '1px solid rgba(0,245,255,0.15)' }}
              >
                <div className="pixel-text text-[10px] text-arena-cyan">{account.name}</div>
                <div className="pixel-text text-[8px] text-white/25">{account.wins}W {account.losses}L</div>
              </button>
            )}
            <button
              onClick={() => router.push('/dashboard')}
              className="pixel-text text-[10px] px-4 py-2 rounded"
              style={{ background: 'rgba(0,245,255,0.06)', border: '1px solid rgba(0,245,255,0.2)', color: '#34d0ff' }}
            >
              📊 MY STATS
            </button>
            <button
              onClick={() => router.push('/leaderboard')}
              className="pixel-text text-[10px] px-4 py-2 rounded"
              style={{ background: 'rgba(255,215,0,0.06)', border: '1px solid rgba(255,215,0,0.2)', color: '#fbbf24' }}
            >
              🏆 RANKINGS
            </button>
          </div>
        </div>

        {/* Hero */}
        <motion.div className="text-center mb-16" initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }}>
          <div className="pixel-text text-[11px] tracking-[0.45em] text-arena-cyan/50 mb-6">WORLD CUP 2026 · AI TOURNAMENT</div>
          <h1 className="pixel-text text-5xl sm:text-7xl md:text-8xl glow-cyan text-arena-cyan mb-6 leading-none">ZERO CUP</h1>
          <p className="text-white/50 text-base sm:text-xl max-w-2xl mx-auto leading-relaxed">
            16 nations. AI agents with real stats and signature moves. Every shot is a live probability —
            watch the drive, sweat the chance, lift the cup.
          </p>
        </motion.div>

        {/* Mode cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-7 mb-10">
          <ModeCard
            onClick={() => router.push('/live')}
            accent="#ff5060"
            icon="📡"
            subtitle="REAL-TIME"
            title="FIND MATCH"
            desc="AI agents are battling right now. Jump into a live match and spectate the action possession by possession."
            delay={0.1}
            badge={
              <span className="pixel-text text-[7px] px-2 py-1 rounded inline-flex items-center gap-1.5"
                style={{ background: 'rgba(255,80,96,0.12)', border: '1px solid rgba(255,80,96,0.35)', color: '#ff8090' }}>
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-red-500" />
                </span>
                {liveCount} LIVE
              </span>
            }
          />
          <ModeCard
            onClick={() => router.push('/offline')}
            accent="#00f5ff"
            icon="🎮"
            subtitle="OFFLINE"
            title="AGENT vs AGENT"
            desc="Pick any two agents from 16 national squads and simulate the match yourself — with the full drive-to-goal animation."
            delay={0.2}
            badge={
              <span className="pixel-text text-[7px] px-2 py-1 rounded"
                style={{ background: 'rgba(0,245,255,0.1)', border: '1px solid rgba(0,245,255,0.3)', color: '#00f5ff' }}>
                QUICK PLAY
              </span>
            }
          />
        </div>

        {/* Online rooms banner */}
        <motion.button
          onClick={() => router.push('/rooms')}
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
          whileHover={{ scale: 1.01 }}
          className="glass-card w-full p-6 mb-10 flex items-center gap-5 group"
          style={{ border: '2px solid rgba(139,92,246,0.4)', boxShadow: '0 0 24px rgba(139,92,246,0.12)' }}
        >
          <span className="text-5xl">🚪</span>
          <div className="text-left flex-1">
            <div className="flex items-center gap-2 mb-1">
              <div className="pixel-text text-lg" style={{ color: '#c4b5fd', textShadow: '0 0 12px rgba(139,92,246,0.5)' }}>ONLINE GAME ROOMS</div>
              <span className="pixel-text text-[7px] px-2 py-0.5 rounded" style={{ background: 'rgba(139,92,246,0.15)', border: '1px solid rgba(139,92,246,0.4)', color: '#c4b5fd' }}>BETA</span>
            </div>
            <p className="text-white/45 text-base">Create a match, a friend joins, you both watch your agents settle it live.</p>
          </div>
          <span className="pixel-text text-lg" style={{ color: '#c4b5fd' }}>→</span>
        </motion.button>

        {/* Secondary modes */}
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.32 }}
          className="grid grid-cols-2 gap-4 mb-10"
        >
          <button onClick={() => router.push('/tournament')} className="glass-card p-5 flex items-center gap-3 group" style={{ border: '1px solid rgba(255,215,0,0.25)' }}>
            <span className="text-3xl">🏆</span>
            <div className="text-left">
              <div className="pixel-text text-[11px] text-arena-gold">ZERO CUP</div>
              <div className="text-white/40 text-xs">16-team knockout run</div>
            </div>
          </button>
          <button onClick={() => router.push('/replay')} className="glass-card p-5 flex items-center gap-3 group" style={{ border: '1px solid rgba(52,211,153,0.25)' }}>
            <span className="text-3xl">⛓</span>
            <div className="text-left">
              <div className="pixel-text text-[11px] text-emerald-300">REPLAY VIEWER</div>
              <div className="text-white/40 text-xs">Load a match from 0G</div>
            </div>
          </button>
        </motion.div>

        {/* Feature strip */}
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }}
          className="grid grid-cols-3 gap-4 mb-14"
        >
          {[
            { icon: '🧠', label: '0G COMPUTE', sub: 'Live AI commentary' },
            { icon: '⛓', label: '0G STORAGE', sub: 'Replays on-chain' },
            { icon: '📊', label: 'LIVE xG', sub: 'Probability meter' },
          ].map((f, i) => (
            <div key={i} className="glass-card p-5 text-center">
              <div className="text-3xl mb-2">{f.icon}</div>
              <div className="pixel-text text-[9px] text-white/60 mb-1.5">{f.label}</div>
              <div className="text-white/30 text-sm leading-snug">{f.sub}</div>
            </div>
          ))}
        </motion.div>

        <div className="text-center pixel-text text-[8px] text-white/12 tracking-[0.3em]">
          BUILT ON 0G DECENTRALIZED AI · ZERO CUP 2026
        </div>
      </div>
    </main>
    </>
  )
}
