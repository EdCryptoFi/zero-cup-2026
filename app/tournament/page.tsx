'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { TEAMS } from '@/lib/players-data'
import { Player, Team } from '@/lib/types'
import TeamGrid from '@/components/TeamGrid'
import Confetti from '@/components/Confetti'
import {
  TournamentState, ROUND_NAMES, createTournament, applyUserResult, load, clear, save,
} from '@/lib/tournament'

function MatchRow({ m, you }: { m: any; you: boolean }) {
  const done = !!m.winner
  return (
    <div className="flex items-center gap-2 px-3 py-2 rounded text-[11px]"
      style={{ background: you ? 'rgba(0,245,255,0.08)' : 'rgba(255,255,255,0.02)', border: `1px solid ${you ? 'rgba(0,245,255,0.3)' : 'rgba(255,255,255,0.06)'}` }}>
      <span className="text-base">{m.a.flag}</span>
      <span className={`pixel-text text-[8px] flex-1 truncate ${m.winner === 'a' ? 'text-white' : 'text-white/40'}`}>{m.a.name}</span>
      <span className="pixel-text text-[9px] text-white/60">{done ? `${m.scoreA}-${m.scoreB}` : 'vs'}</span>
      <span className={`pixel-text text-[8px] flex-1 truncate text-right ${m.winner === 'b' ? 'text-white' : 'text-white/40'}`}>{m.b.name}</span>
      <span className="text-base">{m.b.flag}</span>
    </div>
  )
}

export default function TournamentPage() {
  const router = useRouter()
  const [state, setState] = useState<TournamentState | null>(null)
  const [picking, setPicking] = useState(false)
  const [ready, setReady] = useState(false)

  // On mount: apply any pending result from a played match, then load state.
  useEffect(() => {
    let s = load()
    try {
      const raw = sessionStorage.getItem('zc_tournament_result')
      if (raw && s && s.status === 'active' && s.yourMatchIdx >= 0) {
        const { youWon, youScore, oppScore } = JSON.parse(raw)
        s = applyUserResult(s, youWon, youScore, oppScore)
      }
    } catch { /* ignore */ }
    finally { sessionStorage.removeItem('zc_tournament_result') }
    setState(s); setReady(true)
  }, [])

  function start(player: Player, _team: Team) {
    setState(createTournament(player.id)); setPicking(false)
  }
  function newCup() { clear(); setState(null); setPicking(true) }

  function playYourMatch() {
    if (!state || state.yourMatchIdx < 0) return
    const m = state.matches[state.yourMatchIdx]
    const you = m.a.playerId === state.yourPlayerId ? m.a : m.b
    const opp = m.a.playerId === state.yourPlayerId ? m.b : m.a
    save(state)
    router.push(`/match?a=${you.playerId}&b=${opp.playerId}&ret=tournament`)
  }

  if (!ready) return <div className="h-screen flex items-center justify-center"><div className="pixel-text text-arena-cyan animate-pulse">LOADING…</div></div>

  return (
    <main className="min-h-screen relative scanlines">
      <div className="fixed inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse at 50% 0%, rgba(255,215,0,0.06) 0%, transparent 60%)' }} />
      {state?.status === 'champion' && <Confetti trigger={1} />}
      <div className="relative z-10 max-w-2xl mx-auto px-4 py-8">
        <button onClick={() => router.push('/')} className="pixel-text text-[8px] text-white/30 hover:text-white/60 mb-6 block">← HOME</button>
        <div className="pixel-text text-[8px] text-arena-gold/50 tracking-[0.4em] mb-2">KNOCKOUT · 16 NATIONS</div>
        <h1 className="pixel-text text-3xl text-arena-gold glow-gold mb-6">🏆 ZERO CUP</h1>

        {/* No tournament yet → pick agent */}
        {!state && !picking && (
          <div className="glass-card p-8 text-center">
            <div className="text-5xl mb-3">🏆</div>
            <p className="text-white/50 text-sm mb-5">Pick your agent and fight through 4 knockout rounds to lift the Zero Cup.</p>
            <button onClick={() => setPicking(true)} className="btn-gold pixel-text text-[10px]" style={{ width: 'auto', padding: '12px 28px' }}>START A CUP RUN</button>
          </div>
        )}

        {picking && (
          <div className="glass-card p-4">
            <TeamGrid teams={TEAMS} selectedPlayer={null} onSelect={start} label="PICK YOUR AGENT" labelColor="#fbbf24" />
          </div>
        )}

        {/* Champion */}
        {state?.status === 'champion' && (
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="glass-card p-8 text-center" style={{ border: '2px solid #FFD700' }}>
            <div className="text-6xl mb-3">{state.championFlag}</div>
            <div className="pixel-text text-[9px] text-white/40 mb-1">ZERO CUP CHAMPION</div>
            <div className="pixel-text text-2xl text-arena-gold glow-gold mb-4">{state.championName}</div>
            <button onClick={newCup} className="btn-gold pixel-text text-[9px]" style={{ width: 'auto', padding: '12px 28px' }}>🏆 NEW CUP RUN</button>
          </motion.div>
        )}

        {/* Eliminated */}
        {state?.status === 'eliminated' && (
          <div className="glass-card p-8 text-center" style={{ border: '1px solid rgba(239,83,80,0.3)' }}>
            <div className="text-5xl mb-3">😞</div>
            <div className="pixel-text text-[11px] text-red-400 mb-2">ELIMINATED</div>
            <div className="text-white/40 text-sm mb-5">Knocked out in the {ROUND_NAMES[state.round]}. Better luck next run.</div>
            <button onClick={newCup} className="btn-gold pixel-text text-[9px]" style={{ width: 'auto', padding: '12px 28px' }}>↻ NEW CUP RUN</button>
          </div>
        )}

        {/* Active bracket */}
        {state?.status === 'active' && (
          <>
            <div className="flex items-center justify-between mb-4">
              <div className="pixel-text text-[11px] text-arena-cyan">{ROUND_NAMES[state.round]}</div>
              <button onClick={newCup} className="pixel-text text-[7px] text-white/25 hover:text-white/50">↻ RESTART</button>
            </div>

            {state.yourMatchIdx >= 0 && (() => {
              const m = state.matches[state.yourMatchIdx]
              const you = m.a.playerId === state.yourPlayerId ? m.a : m.b
              const opp = m.a.playerId === state.yourPlayerId ? m.b : m.a
              return (
                <div className="glass-card p-5 mb-5 text-center" style={{ border: '2px solid rgba(0,245,255,0.3)' }}>
                  <div className="pixel-text text-[8px] text-white/40 mb-3">YOUR MATCH</div>
                  <div className="flex items-center justify-center gap-5 mb-4">
                    <div className="text-center"><div className="text-3xl">{you.flag}</div><div className="pixel-text text-[9px] text-arena-cyan mt-1">{you.name}</div></div>
                    <div className="pixel-text text-arena-gold text-xl glow-gold">VS</div>
                    <div className="text-center"><div className="text-3xl">{opp.flag}</div><div className="pixel-text text-[9px] text-arena-purple mt-1">{opp.name}</div></div>
                  </div>
                  <button onClick={playYourMatch} className="btn-gold pixel-text text-[10px]" style={{ width: 'auto', padding: '12px 28px' }}>⚽ PLAY MATCH</button>
                </div>
              )
            })()}

            <div className="pixel-text text-[8px] text-white/30 tracking-widest mb-2">THIS ROUND</div>
            <div className="space-y-2">
              {state.matches.map((m, i) => <MatchRow key={i} m={m} you={i === state.yourMatchIdx} />)}
            </div>
          </>
        )}
      </div>
    </main>
  )
}
