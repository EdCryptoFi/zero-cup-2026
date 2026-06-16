'use client'

import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { useLiveMatches, LiveMatch } from '@/contexts/LiveMatchContext'

function LiveIndicator() {
  return (
    <span className="inline-flex items-center gap-1">
      <span className="relative flex h-2 w-2">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
        <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500" />
      </span>
      <span className="pixel-text text-[7px] text-red-400">LIVE</span>
    </span>
  )
}

function LiveMatchCard({ match, onClick }: { match: LiveMatch; onClick: () => void }) {
  const poss = match.currentIdx >= 0 ? match.result.possessions[match.currentIdx] : null
  const attacker = poss
    ? (poss.attackerId === match.playerA.id ? match.playerA : match.playerB)
    : null

  return (
    <motion.button
      onClick={onClick}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className="w-full text-left"
    >
      <div
        className="glass-card overflow-hidden"
        style={{
          border: match.finished
            ? '1px solid rgba(255,255,255,0.08)'
            : '1px solid rgba(0,245,255,0.2)',
        }}
      >
        {/* Header */}
        <div className="px-4 py-2 flex items-center justify-between"
          style={{ background: 'rgba(0,245,255,0.04)' }}
        >
          {match.finished ? (
            <span className="pixel-text text-[7px] text-white/30">FULL TIME</span>
          ) : (
            <LiveIndicator />
          )}
          <span className="pixel-text text-[7px] text-white/30">
            {match.finished ? '90\'' : `${match.minute}\'`}
          </span>
        </div>

        {/* Score row */}
        <div className="px-4 py-4 flex items-center gap-3">
          {/* Team A */}
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <span className="text-2xl flex-shrink-0">{match.teamA.flag}</span>
            <div className="min-w-0">
              <div className="pixel-text text-[9px] text-white truncate">{match.playerA.shortName}</div>
              <div className="pixel-text text-[7px] text-white/30">{match.teamA.code}</div>
            </div>
          </div>

          {/* Score */}
          <div className="flex items-center gap-3 flex-shrink-0">
            <span
              className="pixel-text text-2xl"
              style={{ color: match.scoreA > match.scoreB ? '#00f5ff' : 'rgba(255,255,255,0.5)' }}
            >
              {match.scoreA}
            </span>
            <span className="pixel-text text-[10px] text-white/20">-</span>
            <span
              className="pixel-text text-2xl"
              style={{ color: match.scoreB > match.scoreA ? '#cc44ff' : 'rgba(255,255,255,0.5)' }}
            >
              {match.scoreB}
            </span>
          </div>

          {/* Team B */}
          <div className="flex items-center gap-2 flex-1 min-w-0 justify-end text-right">
            <div className="min-w-0">
              <div className="pixel-text text-[9px] text-white truncate">{match.playerB.shortName}</div>
              <div className="pixel-text text-[7px] text-white/30">{match.teamB.code}</div>
            </div>
            <span className="text-2xl flex-shrink-0">{match.teamB.flag}</span>
          </div>
        </div>

        {/* Last action */}
        {attacker && !match.finished && (
          <div className="px-4 pb-3">
            <div className="text-[11px] text-white/40 truncate">
              {poss?.scored
                ? `⚽ GOAL — ${attacker.shortName.toUpperCase()}!`
                : `${attacker.shortName.toUpperCase()} in possession...`
              }
            </div>
          </div>
        )}

        {/* Watch button */}
        <div
          className="px-4 py-2 flex items-center justify-between"
          style={{ background: 'rgba(0,0,0,0.3)' }}
        >
          <div className="flex gap-3">
            {[
              { k: 'OVR', vA: match.playerA.overall, vB: match.playerB.overall },
            ].map(({ k, vA, vB }) => (
              <span key={k} className="pixel-text text-[7px] text-white/20">
                {vA} {k} {vB}
              </span>
            ))}
          </div>
          {!match.finished && (
            <span className="pixel-text text-[8px] text-arena-cyan">WATCH →</span>
          )}
        </div>
      </div>
    </motion.button>
  )
}

export default function LivePage() {
  const router = useRouter()
  const { matches } = useLiveMatches()

  const activeMatches = matches.filter(m => !m.finished)
  const finishedMatches = matches.filter(m => m.finished)

  return (
    <main className="min-h-screen relative scanlines">
      <div className="fixed inset-0 pointer-events-none" style={{
        backgroundImage: 'radial-gradient(ellipse at 50% 0%, rgba(0,245,255,0.04) 0%, transparent 60%)',
      }} />

      <div className="relative z-10 max-w-2xl mx-auto px-4 py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <button
            onClick={() => router.push('/')}
            className="pixel-text text-[8px] text-white/30 hover:text-white/60 mb-6 block"
          >
            ← BACK
          </button>

          <div className="pixel-text text-[8px] tracking-[0.4em] text-arena-cyan/40 mb-2">
            ZERO CUP 2026
          </div>
          <h1 className="pixel-text text-3xl text-arena-gold glow-gold mb-1">
            FIND MATCH LIVE
          </h1>
          <p className="text-white/30 text-sm">
            AI agents battling in real-time. Pick a match to spectate.
          </p>
        </motion.div>

        {/* Live matches */}
        {matches.length === 0 ? (
          <div className="glass-card p-8 text-center">
            <div className="pixel-text text-[9px] text-arena-cyan animate-pulse">
              LOADING MATCHES...
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {activeMatches.length > 0 && (
              <>
                <div className="pixel-text text-[8px] text-white/30 tracking-widest flex items-center gap-3">
                  <LiveIndicator />
                  <span>LIVE NOW</span>
                </div>
                {activeMatches.map(m => (
                  <LiveMatchCard
                    key={m.id}
                    match={m}
                    onClick={() => router.push(`/spectate?id=${m.id}`)}
                  />
                ))}
              </>
            )}

            {finishedMatches.length > 0 && (
              <>
                <div className="pixel-text text-[8px] text-white/20 tracking-widest mt-6">
                  RECENTLY FINISHED
                </div>
                {finishedMatches.map(m => (
                  <LiveMatchCard key={m.id} match={m} onClick={() => {}} />
                ))}
              </>
            )}
          </div>
        )}

        {/* Play your own */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-10 text-center"
        >
          <button onClick={() => router.push('/offline')} className="btn-gold" style={{ width: 'auto', padding: '12px 32px' }}>
            ⚽ PLAY YOUR OWN MATCH
          </button>
        </motion.div>
      </div>
    </main>
  )
}
