'use client'

import { Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import dynamic from 'next/dynamic'
import { useLiveMatches } from '@/contexts/LiveMatchContext'
import { FootballFrame } from '@/lib/pixel-football'

const MatchScene = dynamic(() => import('@/components/Match/PitchTopDown'), { ssr: false })

function LivePulse() {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="relative flex h-2.5 w-2.5">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500" />
      </span>
      <span className="pixel-text text-[8px] text-red-400 animate-pulse">LIVE</span>
    </span>
  )
}

function SpectateContent() {
  const router = useRouter()
  const params = useSearchParams()
  const { getMatch } = useLiveMatches()
  const id = params.get('id')
  const match = id ? getMatch(id) : undefined

  if (!match) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <div className="pixel-text text-[9px] text-white/40">MATCH NOT FOUND</div>
        <button onClick={() => router.push('/live')} className="btn-primary pixel-text text-[9px]">
          ← BACK TO LIVE
        </button>
      </div>
    )
  }

  const poss = match.currentIdx >= 0 ? match.result.possessions[match.currentIdx] : null
  const isAttackA = poss?.attackerId === match.playerA.id
  const phase = match.finished
    ? 'end' as const
    : poss
      ? (isAttackA ? 'attackA' as const : 'attackB' as const)
      : 'idle' as const

  const frameA: FootballFrame = match.finished ? 'idle'
    : isAttackA ? 'run0' : 'idle'
  const frameB: FootballFrame = match.finished ? 'idle'
    : !isAttackA && poss ? 'run1' : 'idle'
  const ballX = match.finished ? 0 : isAttackA ? -0.5 : 0.5

  const possession = match.currentIdx >= 0
    ? `${Math.floor(((match.currentIdx + 1) / match.result.possessions.length) * 10)}/10`
    : '0/10'

  const winner = match.finished
    ? (match.scoreA > match.scoreB
        ? { player: match.playerA, team: match.teamA, score: `${match.scoreA}-${match.scoreB}` }
        : match.scoreB > match.scoreA
          ? { player: match.playerB, team: match.teamB, score: `${match.scoreA}-${match.scoreB}` }
          : null)
    : null

  return (
    <main className="min-h-screen relative overflow-hidden" style={{ background: '#060912' }}>
      {/* 3D Pitch */}
      <div className="absolute inset-0">
        <MatchScene
          playerA={match.playerA} playerB={match.playerB}
          teamA={match.teamA} teamB={match.teamB}
          frameA={frameA} frameB={frameB}
          ballX={ballX} phase={phase}
        />
      </div>

      {/* HUD */}
      <div className="relative z-10 min-h-screen flex flex-col">
        {/* SNES Chrome Score Bar */}
        <div style={{ display: 'flex', alignItems: 'center', padding: '10px 14px', background: 'linear-gradient(#cfd9ec,#7c8aa8)', border: '4px solid #060a14', boxShadow: 'inset 2px 2px 0 #fff, inset -2px -2px 0 #4a5670, 0 5px 0 #2a3550', margin: '8px 8px 0' }}>
          {/* Team A */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1 }}>
            <span style={{ fontSize: 28 }}>{match.teamA.flag}</span>
            <div>
              <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 10, color: '#0a1530', textShadow: '1px 1px 0 rgba(255,255,255,0.6)' }}>{match.playerA.shortName}</div>
              <div style={{ fontFamily: "'VT323', monospace", fontSize: 16, color: '#2a3a5a' }}>{match.teamA.code}</div>
            </div>
          </div>

          {/* Score center */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, background: '#0c1426', border: '3px solid #060a14', boxShadow: 'inset 2px 2px 0 #1c2a4c, inset -2px -2px 0 #000', padding: '6px 18px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 28, color: '#2dff8a', textShadow: '0 0 10px #2dff8a55' }}>{match.scoreA}</span>
              <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 20, color: '#4a5670' }}>:</span>
              <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 28, color: '#ff3b5c', textShadow: '0 0 10px #ff3b5c55' }}>{match.scoreB}</span>
            </div>
            {match.finished ? (
              <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: '#6f7da0' }}>FT</span>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 8, height: 8, background: '#ff3b5c', boxShadow: '0 0 6px #ff3b5c', display: 'inline-block' }} className="snes-livedot" />
                <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: '#ff3b5c' }}>LIVE</span>
                <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: '#6f7da0' }}>{match.minute}&apos;</span>
              </div>
            )}
          </div>

          {/* Team B */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, justifyContent: 'flex-end' }}>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 10, color: '#0a1530', textShadow: '1px 1px 0 rgba(255,255,255,0.6)' }}>{match.playerB.shortName}</div>
              <div style={{ fontFamily: "'VT323', monospace", fontSize: 16, color: '#2a3a5a' }}>{match.teamB.code}</div>
            </div>
            <span style={{ fontSize: 28 }}>{match.teamB.flag}</span>
          </div>
        </div>

        <div className="flex-1" />

        {/* Bottom */}
        <div className="p-3">
          {match.finished && winner ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="snes-card"
              style={{ padding: 24, textAlign: 'center' }}
            >
              <div style={{ fontSize: 36, marginBottom: 10 }}>{winner.team.flag}</div>
              <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 9, color: '#6f7da0', marginBottom: 8 }}>WINNER</div>
              <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 18, color: '#ffd23d', textShadow: '2px 2px 0 #5a3a00', marginBottom: 6 }}>
                {winner.player.shortName}
              </div>
              <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 28, color: '#2dff8a', textShadow: '0 0 16px #2dff8a55', marginBottom: 18 }}>
                {winner.score}
              </div>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
                <button onClick={() => router.push('/live')} className="snes-btn-sec" style={{ fontSize: 9 }}>
                  ← FIND MATCH
                </button>
                <button onClick={() => router.push('/offline')} className="snes-btn" style={{ fontSize: 9 }}>
                  ⚽ PLAY
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key={poss?.possession}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="snes-card"
              style={{ padding: 16 }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ width: 8, height: 8, background: '#ff3b5c', boxShadow: '0 0 6px #ff3b5c', display: 'inline-block' }} className="snes-livedot" />
                  <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: '#6f7da0' }}>POSSESSION {possession}</span>
                </div>
                <button
                  onClick={() => router.push('/live')}
                  style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: '#6f7da0', background: 'none', border: 'none', cursor: 'pointer' }}
                >
                  ← EXIT
                </button>
              </div>
              {poss && (
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                    <div
                      style={{
                        fontFamily: "'Press Start 2P', monospace", fontSize: 9,
                        padding: '4px 8px',
                        background: isAttackA ? match.teamA.primaryColor : match.teamB.primaryColor,
                        color: '#000',
                      }}
                    >
                      {isAttackA ? match.playerA.shortName : match.playerB.shortName}
                    </div>
                    {poss.scored && (
                      <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 10, color: '#ffd23d', textShadow: '0 0 10px #ffd23d88' }} className="animate-pulse">⚽ GOAL!</span>
                    )}
                  </div>
                  <p style={{ fontFamily: "'VT323', monospace", fontSize: 20, color: '#9fb0d0', lineHeight: 1.4 }}>
                    {poss.narrative ?? poss.plays.map(p => p.label).join(' → ')}
                  </p>
                </div>
              )}
              {!poss && (
                <p style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 9, color: '#6f7da0' }} className="animate-pulse">
                  MATCH STARTING...
                </p>
              )}
            </motion.div>
          )}
        </div>
      </div>
    </main>
  )
}

export default function SpectatePage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-arena-bg">
        <div className="pixel-text text-arena-cyan animate-pulse">CONNECTING TO MATCH...</div>
      </div>
    }>
      <SpectateContent />
    </Suspense>
  )
}
