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
    <main className="min-h-screen relative overflow-hidden bg-arena-bg">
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
        {/* Top bar */}
        <div className="flex items-stretch justify-between gap-2 p-3">
          {/* Team A */}
          <div className="glass-card px-3 py-2 flex items-center gap-2 flex-1">
            <span className="text-2xl">{match.teamA.flag}</span>
            <div>
              <div className="pixel-text text-[9px] text-arena-cyan">{match.playerA.shortName}</div>
              <div className="pixel-text text-[7px] text-white/20">{match.teamA.code}</div>
            </div>
          </div>

          {/* Score + live */}
          <div className="glass-card px-4 py-2 flex flex-col items-center justify-center gap-1"
            style={{ border: '2px solid rgba(255,68,0,0.3)' }}
          >
            <div className="flex items-center gap-3">
              <span className="pixel-text text-3xl text-arena-cyan">{match.scoreA}</span>
              <span className="pixel-text text-white/20">:</span>
              <span className="pixel-text text-3xl text-arena-purple">{match.scoreB}</span>
            </div>
            {match.finished ? (
              <span className="pixel-text text-[7px] text-white/30">FT</span>
            ) : (
              <div className="flex items-center gap-2">
                <LivePulse />
                <span className="pixel-text text-[7px] text-white/30">{match.minute}&apos;</span>
              </div>
            )}
          </div>

          {/* Team B */}
          <div className="glass-card px-3 py-2 flex items-center gap-2 flex-1 justify-end">
            <div className="text-right">
              <div className="pixel-text text-[9px] text-arena-purple">{match.playerB.shortName}</div>
              <div className="pixel-text text-[7px] text-white/20">{match.teamB.code}</div>
            </div>
            <span className="text-2xl">{match.teamB.flag}</span>
          </div>
        </div>

        <div className="flex-1" />

        {/* Bottom */}
        <div className="p-3">
          {match.finished && winner ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-card p-5 text-center"
              style={{ border: `2px solid ${winner.team.primaryColor}` }}
            >
              <div className="text-3xl mb-2">{winner.team.flag}</div>
              <div className="pixel-text text-[8px] text-white/30 mb-1">WINNER</div>
              <div
                className="pixel-text text-xl mb-1"
                style={{ color: winner.team.primaryColor, textShadow: `0 0 16px ${winner.team.primaryColor}` }}
              >
                {winner.player.shortName}
              </div>
              <div className="pixel-text text-arena-gold text-2xl glow-gold mb-4">
                {winner.score}
              </div>
              <div className="flex gap-3 justify-center">
                <button onClick={() => router.push('/live')} className="btn-primary pixel-text text-[8px]">
                  ← FIND MATCH
                </button>
                <button onClick={() => router.push('/offline')} className="btn-gold pixel-text text-[8px]" style={{ width: 'auto', padding: '10px 20px' }}>
                  ⚽ PLAY
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key={poss?.possession}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="glass-card p-4"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <LivePulse />
                  <span className="pixel-text text-[8px] text-white/30">POSSESSION {possession}</span>
                </div>
                <button
                  onClick={() => router.push('/live')}
                  className="pixel-text text-[8px] text-white/20 hover:text-white/50"
                >
                  ← EXIT
                </button>
              </div>
              {poss && (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <div
                      className="pixel-text text-[8px] px-2 py-0.5 rounded"
                      style={{
                        background: isAttackA ? match.teamA.primaryColor : match.teamB.primaryColor,
                        color: '#000',
                      }}
                    >
                      {isAttackA ? match.playerA.shortName : match.playerB.shortName}
                    </div>
                    {poss.scored && (
                      <span className="pixel-text text-[9px] text-arena-gold glow-gold animate-pulse">⚽ GOAL!</span>
                    )}
                  </div>
                  <p className="text-white/60 text-sm leading-relaxed">
                    {poss.narrative ?? poss.plays.map(p => p.label).join(' → ')}
                  </p>
                </div>
              )}
              {!poss && (
                <p className="text-white/30 text-sm pixel-text text-[8px] animate-pulse">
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
