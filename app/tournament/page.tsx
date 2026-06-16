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

  if (!ready) return (
    <div className="zc-page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
      <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 11, color: '#2dff8a' }}>LOADING…</div>
    </div>
  )

  return (
    <div className="zc-page zc-crt">
      <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 9001, opacity: .5, backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='2' height='2'%3E%3Crect width='1' height='1' fill='%23ffffff' fill-opacity='0.05'/%3E%3Crect x='1' y='1' width='1' height='1' fill='%23ffffff' fill-opacity='0.05'/%3E%3C/svg%3E\")" }} />
      {state?.status === 'champion' && <Confetti trigger={1} />}

      <header className="snes-header" style={{ position: 'sticky', top: 0, zIndex: 100, display: 'flex', alignItems: 'center', gap: 14, padding: '12px 18px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }} onClick={() => router.push('/')}>
          <div style={{ width: 30, height: 30, display: 'grid', placeItems: 'center', background: 'linear-gradient(#39ff95,#0fae5c)', border: '3px solid #04210f', boxShadow: 'inset 2px 2px 0 #b6ffd6, inset -2px -2px 0 #067a3e', fontSize: 16 }}>⚽</div>
          <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 13, color: '#2dff8a', textShadow: '2px 2px 0 #04210f', letterSpacing: 1 }}>ZERO CUP</span>
        </div>
        <button onClick={() => router.push('/')} className="snes-btn-sec" style={{ fontSize: 8, padding: '8px 10px' }}>◄ BACK</button>
        <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 10, color: '#ffd23d', textShadow: '2px 2px 0 #5a3a00', letterSpacing: 1 }}>ZERO CUP BRACKET</span>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
          <button onClick={() => router.push('/leaderboard')} className="snes-btn-sec" style={{ fontSize: 8, padding: '8px 9px' }}>RANKINGS</button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: '#2dff8a', border: '3px solid #060a14', background: '#0a1124', boxShadow: 'inset 2px 2px 0 #1c2a4c', padding: '7px 9px' }}>
            <span style={{ width: 8, height: 8, background: '#2dff8a', boxShadow: '0 0 8px #2dff8a', display: 'inline-block' }} />0G
          </div>
        </div>
      </header>

      <main style={{ maxWidth: 1120, margin: '0 auto', padding: '22px 18px' }}>
        <div style={{ textAlign: 'center', marginBottom: 18 }}>
          <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: '#c9a6ff', letterSpacing: 2 }}>16-TEAM KNOCKOUT · ON-CHAIN BRACKET</div>
        </div>

        {/* No tournament yet */}
        {!state && !picking && (
          <div style={{ padding: 40, textAlign: 'center', background: 'linear-gradient(#1a1430,#120d24)', border: '4px solid #060a14', boxShadow: 'inset 3px 3px 0 #4a3a7d, inset -3px -3px 0 #060a14' }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>🏆</div>
            <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 11, color: '#ffd23d', marginBottom: 12 }}>ZERO CUP 2026</div>
            <p style={{ fontSize: 18, color: '#b0a0d8', marginBottom: 22 }}>Pick your agent and fight through 4 knockout rounds to lift the Zero Cup.</p>
            <button onClick={() => setPicking(true)} className="snes-btn" style={{ fontSize: 10, padding: '14px 28px' }}>START A CUP RUN</button>
          </div>
        )}

        {picking && (
          <div style={{ background: 'linear-gradient(#13233f,#0d1830)', border: '4px solid #060a14', boxShadow: 'inset 3px 3px 0 #2f4068, inset -3px -3px 0 #060a14', padding: 16 }}>
            <TeamGrid teams={TEAMS} selectedPlayer={null} onSelect={start} label="PICK YOUR AGENT" labelColor="#ffd23d" />
          </div>
        )}

        {/* Champion */}
        {state?.status === 'champion' && (
          <div style={{ padding: 40, textAlign: 'center', background: 'linear-gradient(#2a2010,#1a1408)', border: '4px solid #060a14', boxShadow: 'inset 3px 3px 0 #7a5a1a, inset -3px -3px 0 #060a14, 0 6px 0 #0a0804' }}>
            <div style={{ fontSize: 56, marginBottom: 12 }}>{state.championFlag}</div>
            <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 9, color: '#b89a3a', marginBottom: 6 }}>ZERO CUP CHAMPION</div>
            <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 20, color: '#ffd23d', textShadow: '2px 2px 0 #5a3a00', marginBottom: 22 }}>{state.championName}</div>
            <button onClick={newCup} className="snes-btn" style={{ fontSize: 10, padding: '14px 28px' }}>🏆 NEW CUP RUN</button>
          </div>
        )}

        {/* Eliminated */}
        {state?.status === 'eliminated' && (
          <div style={{ padding: 40, textAlign: 'center', background: 'linear-gradient(#13233f,#0d1830)', border: '4px solid #060a14', boxShadow: 'inset 3px 3px 0 #2f4068, inset -3px -3px 0 #060a14' }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>😞</div>
            <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 11, color: '#ff3b5c', marginBottom: 10 }}>ELIMINATED</div>
            <div style={{ fontSize: 20, color: '#9fb0d0', marginBottom: 22 }}>Knocked out in the {ROUND_NAMES[state.round]}. Better luck next run.</div>
            <button onClick={newCup} className="snes-btn" style={{ fontSize: 10, padding: '14px 28px' }}>↻ NEW CUP RUN</button>
          </div>
        )}

        {/* Active bracket */}
        {state?.status === 'active' && (
          <>
            {state.yourMatchIdx >= 0 && (() => {
              const m = state.matches[state.yourMatchIdx]
              const you = m.a.playerId === state.yourPlayerId ? m.a : m.b
              const opp = m.a.playerId === state.yourPlayerId ? m.b : m.a
              return (
                <div style={{ marginBottom: 20, padding: 22, textAlign: 'center', background: 'linear-gradient(#13233f,#0d1830)', border: '4px solid #2dff8a', boxShadow: 'inset 3px 3px 0 #2f4068, inset -3px -3px 0 #060a14' }}>
                  <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: '#2dff8a', marginBottom: 14 }}>YOUR MATCH · {ROUND_NAMES[state.round]}</div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 28, marginBottom: 18 }}>
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: 32 }}>{you.flag}</div>
                      <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 10, color: '#2dff8a', marginTop: 8 }}>{you.name}</div>
                    </div>
                    <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 22, color: '#ffd23d', textShadow: '2px 2px 0 #5a3a00' }}>VS</div>
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: 32 }}>{opp.flag}</div>
                      <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 10, color: '#ff8da0', marginTop: 8 }}>{opp.name}</div>
                    </div>
                  </div>
                  <button onClick={playYourMatch} className="snes-btn" style={{ fontSize: 11, padding: '14px 32px' }}>⚽ PLAY MATCH</button>
                </div>
              )
            })()}

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 9, color: '#3ad8ff' }}>{ROUND_NAMES[state.round]}</span>
              <button onClick={newCup} style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7, color: '#6f7da0', background: 'none', border: 'none', cursor: 'pointer' }}>↻ RESTART</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {state.matches.map((m, i) => {
                const done = !!m.winner
                const isYours = i === state.yourMatchIdx
                return (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', background: isYours ? 'rgba(45,255,138,0.06)' : '#0d1830', border: `3px solid ${isYours ? '#2dff8a' : '#060a14'}`, boxShadow: 'inset 2px 2px 0 rgba(255,255,255,.04)' }}>
                    <span style={{ fontSize: 22 }}>{m.a.flag}</span>
                    <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 9, color: m.winner === 'a' ? '#fff' : '#6f7da0', flex: 1 }}>{m.a.name}</span>
                    <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 10, color: '#ffd23d', padding: '0 8px' }}>{done ? `${m.scoreA}-${m.scoreB}` : 'VS'}</span>
                    <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 9, color: m.winner === 'b' ? '#fff' : '#6f7da0', flex: 1, textAlign: 'right' }}>{m.b.name}</span>
                    <span style={{ fontSize: 22 }}>{m.b.flag}</span>
                  </div>
                )
              })}
            </div>
          </>
        )}
      </main>
    </div>
  )
}
