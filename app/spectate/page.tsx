'use client'

import { Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import dynamic from 'next/dynamic'
import { useLiveMatches } from '@/contexts/LiveMatchContext'
import { FootballFrame } from '@/lib/pixel-football'

const MatchScene = dynamic(() => import('@/components/Match/PitchTopDown'), { ssr: false })

function SpectateContent() {
  const router = useRouter()
  const params = useSearchParams()
  const { getMatch } = useLiveMatches()
  const id = params.get('id')
  const match = id ? getMatch(id) : undefined

  if (!match) {
    return (
      <div className="zc-page zc-crt" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
        <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 11, color: '#6f7da0', marginBottom: 20 }}>MATCH NOT FOUND</div>
        <button onClick={() => router.push('/live')} className="snes-btn" style={{ fontSize: 9, padding: '12px 22px' }}>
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

  const frameA: FootballFrame = match.finished ? 'idle' : isAttackA ? 'run0' : 'idle'
  const frameB: FootballFrame = match.finished ? 'idle' : !isAttackA && poss ? 'run1' : 'idle'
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

  const xgA = Math.round(30 + match.scoreA * 18 + (isAttackA ? 12 : 0))
  const xgB = Math.round(30 + match.scoreB * 18 + (!isAttackA ? 12 : 0))

  return (
    <main className="min-h-screen relative overflow-hidden" style={{ background: '#060912' }}>
      {/* Pitch canvas — full screen, untouched */}
      <div className="absolute inset-0">
        <MatchScene
          playerA={match.playerA} playerB={match.playerB}
          teamA={match.teamA} teamB={match.teamB}
          frameA={frameA} frameB={frameB}
          ballX={ballX} phase={phase}
        />
      </div>

      {/* HUD overlay */}
      <div className="relative z-10 min-h-screen flex flex-col pointer-events-none">

        {/* ── Top chrome HUD ── */}
        <div style={{ pointerEvents: 'auto', margin: '8px 8px 0' }}>
          {/* Mini nav row */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4, padding: '6px 12px', background: 'rgba(6,9,18,0.85)', border: '2px solid #060a14', backdropFilter: 'blur(4px)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }} onClick={() => router.push('/')}>
              <div style={{ width: 22, height: 22, display: 'grid', placeItems: 'center', background: 'linear-gradient(#39ff95,#0fae5c)', border: '2px solid #04210f', boxShadow: 'inset 1px 1px 0 #b6ffd6', fontSize: 11 }}>⚽</div>
              <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 9, color: '#2dff8a', textShadow: '1px 1px 0 #04210f' }}>ZERO CUP</span>
            </div>
            <button onClick={() => router.push('/live')} className="snes-btn-sec" style={{ fontSize: 7, padding: '6px 8px' }}>◄ LIVE</button>
            <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7, color: '#3ad8ff' }}>SPECTATING</span>
              <span style={{ width: 7, height: 7, background: '#ff3b5c', boxShadow: '0 0 5px #ff3b5c', display: 'inline-block',
                animation: 'zc-blink 1s steps(1) infinite' }} />
            </div>
          </div>

          {/* Score bar */}
          <div style={{ display: 'flex', alignItems: 'center', padding: '10px 14px', background: 'linear-gradient(#cfd9ec,#7c8aa8)', border: '4px solid #060a14', boxShadow: 'inset 2px 2px 0 #fff, inset -2px -2px 0 #4a5670, 0 5px 0 #2a3550' }}>
            {/* Team A */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1 }}>
              <span style={{ fontSize: 28 }}>{match.teamA.flag}</span>
              <div>
                <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 11, color: '#0a1530', textShadow: '1px 1px 0 rgba(255,255,255,0.6)' }}>{match.playerA.shortName}</div>
                <div style={{ fontFamily: "'VT323', monospace", fontSize: 16, color: '#2a3a5a' }}>{match.teamA.code}</div>
              </div>
            </div>

            {/* Score center */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, background: '#0c1426', border: '3px solid #060a14', boxShadow: 'inset 2px 2px 0 #1c2a4c, inset -2px -2px 0 #000', padding: '8px 20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 32, color: '#2dff8a', textShadow: '0 0 12px #2dff8a66' }}>{match.scoreA}</span>
                <div style={{ textAlign: 'center' }}>
                  {match.finished ? (
                    <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 9, color: '#6f7da0', display: 'block' }}>FT</span>
                  ) : (
                    <>
                      <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: '#ff3b5c', display: 'block',
                        animation: 'zc-blink 1s steps(1) infinite' }}>● LIVE</span>
                      <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 9, color: '#ffd23d', display: 'block', marginTop: 3 }}>{match.minute}&apos;</span>
                    </>
                  )}
                </div>
                <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 32, color: '#ff3b5c', textShadow: '0 0 12px #ff3b5c66' }}>{match.scoreB}</span>
              </div>
              {/* xG mini bar */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7, color: '#2dff8a' }}>{xgA}%</span>
                <div style={{ width: 80, height: 6, background: '#0a1124', border: '2px solid #060a14', display: 'flex', overflow: 'hidden' }}>
                  <div style={{ width: `${xgA / (xgA + xgB) * 100}%`, background: 'linear-gradient(90deg,#2dff8a,#0fae5c)' }} />
                  <div style={{ flex: 1, background: 'linear-gradient(90deg,#ff3b5c,#b02040)' }} />
                </div>
                <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7, color: '#ff3b5c' }}>{xgB}%</span>
              </div>
              <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 6, color: '#4a5670', marginTop: 1 }}>xG DRIVE</div>
            </div>

            {/* Team B */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, justifyContent: 'flex-end' }}>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 11, color: '#0a1530', textShadow: '1px 1px 0 rgba(255,255,255,0.6)' }}>{match.playerB.shortName}</div>
                <div style={{ fontFamily: "'VT323', monospace", fontSize: 16, color: '#2a3a5a' }}>{match.teamB.code}</div>
              </div>
              <span style={{ fontSize: 28 }}>{match.teamB.flag}</span>
            </div>
          </div>
        </div>

        {/* Pitch space — grows to fill */}
        <div className="flex-1" />

        {/* ── Bottom HUD ── */}
        <div style={{ pointerEvents: 'auto', padding: '0 8px 8px' }}>
          {match.finished && winner ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              style={{ padding: 22, textAlign: 'center', background: 'linear-gradient(#13233f,#0d1830)', border: '4px solid #060a14', boxShadow: 'inset 3px 3px 0 #2f4068, inset -3px -3px 0 #060a14, 0 6px 0 #04130a', backdropFilter: 'blur(6px)' }}
            >
              <div style={{ fontSize: 40, marginBottom: 8 }}>{winner.team.flag}</div>
              <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: '#6f7da0', marginBottom: 6 }}>WINNER</div>
              <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 16, color: '#ffd23d', textShadow: '2px 2px 0 #5a3a00', marginBottom: 6 }}>
                {winner.player.shortName}
              </div>
              <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 26, color: '#2dff8a', textShadow: '0 0 16px #2dff8a55', marginBottom: 16 }}>
                {winner.score}
              </div>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
                <button onClick={() => router.push('/live')} className="snes-btn-sec" style={{ fontSize: 8, padding: '10px 14px' }}>← LIVE</button>
                <button onClick={() => router.push('/offline')} className="snes-btn" style={{ fontSize: 8, padding: '10px 14px' }}>⚽ PLAY</button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key={poss?.possession}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              style={{ padding: 14, background: 'rgba(10,17,36,0.92)', border: '4px solid #060a14', boxShadow: 'inset 2px 2px 0 #1c2a4c, inset -2px -2px 0 #000', backdropFilter: 'blur(6px)' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ width: 8, height: 8, background: '#ff3b5c', boxShadow: '0 0 6px #ff3b5c', display: 'inline-block',
                    animation: 'zc-blink 1s steps(1) infinite' }} />
                  <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: '#6f7da0' }}>POSSESSION {possession}</span>
                </div>
                <button
                  onClick={() => router.push('/live')}
                  style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: '#6f7da0', background: 'none', border: 'none', cursor: 'pointer', pointerEvents: 'auto' }}
                >
                  ← EXIT
                </button>
              </div>

              {poss ? (
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                    <div style={{
                      fontFamily: "'Press Start 2P', monospace", fontSize: 8,
                      padding: '5px 10px',
                      background: isAttackA ? 'rgba(45,255,138,0.18)' : 'rgba(255,59,92,0.18)',
                      border: `2px solid ${isAttackA ? '#2dff8a' : '#ff3b5c'}`,
                      color: isAttackA ? '#2dff8a' : '#ff3b5c',
                    }}>
                      {isAttackA ? match.playerA.shortName : match.playerB.shortName}
                    </div>
                    {poss.scored && (
                      <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 10, color: '#ffd23d', textShadow: '0 0 12px #ffd23d88',
                        animation: 'zc-glow 0.8s steps(2) infinite' }}>⚽ GOAL!</span>
                    )}
                    <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7, color: '#4a5670' }}>AGENTS</span>
                      <span style={{ fontSize: 14 }}>{match.teamA.flag}</span>
                      <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7, color: '#ffd23d' }}>VS</span>
                      <span style={{ fontSize: 14 }}>{match.teamB.flag}</span>
                    </div>
                  </div>
                  <p style={{ fontFamily: "'VT323', monospace", fontSize: 20, color: '#9fb0d0', lineHeight: 1.4, margin: 0 }}>
                    {poss.narrative ?? poss.plays.map((p: { label: string }) => p.label).join(' → ')}
                  </p>
                </div>
              ) : (
                <p style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 9, color: '#6f7da0', margin: 0,
                  animation: 'zc-blink 1s steps(1) infinite' }}>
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
      <div className="zc-page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
        <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 11, color: '#2dff8a',
          animation: 'zc-blink 1s steps(1) infinite' }}>CONNECTING TO MATCH...</div>
      </div>
    }>
      <SpectateContent />
    </Suspense>
  )
}
