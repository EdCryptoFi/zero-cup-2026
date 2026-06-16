'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { Player, Team } from '@/lib/types'
import { TEAMS } from '@/lib/players-data'
import TeamGrid from '@/components/TeamGrid'
import { useAccount } from '@/contexts/AccountContext'

// ── Account registration modal ────────────────────────────────────
function AccountModal({ onRegister }: { onRegister: (name: string) => void }) {
  const [name, setName] = useState('')
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="glass-card p-8 max-w-sm w-full text-center"
        style={{ border: '2px solid rgba(0,245,255,0.3)' }}
      >
        <div className="text-4xl mb-4">⚽</div>
        <h2 className="pixel-text text-[12px] text-arena-cyan glow-cyan mb-2">WELCOME</h2>
        <p className="pixel-text text-[8px] text-white/40 mb-6 leading-relaxed">
          ZERO CUP 2026<br />ENTER YOUR NAME TO PLAY
        </p>
        <input
          className="arena-input mb-4 pixel-text text-[11px] uppercase text-center"
          placeholder="YOUR NAME"
          maxLength={16}
          value={name}
          onChange={e => setName(e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, ''))}
          onKeyDown={e => e.key === 'Enter' && name.length >= 2 && onRegister(name)}
          autoFocus
        />
        <button
          onClick={() => onRegister(name || 'PLAYER')}
          className="btn-gold w-full pixel-text text-[10px]"
          disabled={name.length < 2}
        >
          JOIN THE CUP →
        </button>
        <div className="pixel-text text-[7px] text-white/15 mt-4">
          1 ACCOUNT PER DEVICE
        </div>
      </motion.div>
    </div>
  )
}

// ── Offline lobby (agent x agent) ─────────────────────────────────
export default function OfflineLobbyPage() {
  const router = useRouter()
  const { account, isLoaded, register } = useAccount()
  const [playerA, setPlayerA] = useState<{ player: Player; team: Team } | null>(null)
  const [playerB, setPlayerB] = useState<{ player: Player; team: Team } | null>(null)
  const [step, setStep] = useState<'selectA' | 'selectB' | 'ready'>('selectA')

  function handleSelectA(player: Player, team: Team) { setPlayerA({ player, team }); setStep('selectB') }
  function handleSelectB(player: Player, team: Team) {
    if (player.id === playerA?.player.id) return
    setPlayerB({ player, team }); setStep('ready')
  }

  function randomFill() {
    const teamsShuffled = [...TEAMS].sort(() => Math.random() - 0.5)
    const tA = teamsShuffled[0]
    const tB = teamsShuffled[1]
    const pA = tA.players[Math.floor(Math.random() * tA.players.length)]
    const pB = tB.players[Math.floor(Math.random() * tB.players.length)]
    setPlayerA({ player: pA, team: tA })
    setPlayerB({ player: pB, team: tB })
    setStep('ready')
  }

  return (
    <>
      <AnimatePresence>
        {isLoaded && !account && <AccountModal onRegister={register} />}
      </AnimatePresence>

      <main className="min-h-screen relative overflow-hidden scanlines">
        <div className="fixed inset-0 pointer-events-none" style={{
          backgroundImage: 'linear-gradient(rgba(0,245,255,0.02) 1px, transparent 1px), linear-gradient(90deg, rgba(0,245,255,0.02) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
        }} />

        <div className="relative z-10 max-w-6xl mx-auto px-4 py-8">
          {/* Top bar */}
          <div className="flex items-center justify-between mb-8">
            <button
              onClick={() => router.push('/')}
              className="pixel-text text-[8px] text-white/30 hover:text-white/60"
            >
              ← HOME
            </button>
            <div className="flex items-center gap-2">
              {account && (
                <div className="flex items-center gap-2 px-3 py-1.5 rounded" style={{ background: 'rgba(0,245,255,0.06)', border: '1px solid rgba(0,245,255,0.15)' }}>
                  <div className="pixel-text text-[8px] text-arena-cyan">{account.name}</div>
                  <div className="pixel-text text-[7px] text-white/25">{account.wins}W {account.losses}L</div>
                </div>
              )}
              <button
                onClick={() => router.push('/leaderboard')}
                className="pixel-text text-[8px] px-3 py-1.5 rounded"
                style={{ background: 'rgba(255,215,0,0.06)', border: '1px solid rgba(255,215,0,0.2)', color: '#fbbf24' }}
              >
                🏆 RANKINGS
              </button>
            </div>
          </div>

          {/* Header */}
          <motion.div className="text-center mb-8" initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
            <div className="pixel-text text-[7px] tracking-[0.4em] text-arena-cyan/40 mb-3">OFFLINE · AGENT vs AGENT</div>
            <h1 className="pixel-text text-3xl md:text-4xl glow-cyan text-arena-cyan mb-2">QUICK MATCH</h1>
            <div className="pixel-text text-[9px] text-arena-gold/70 tracking-widest">⚽ PICK TWO AGENTS TO SIMULATE ⚽</div>
          </motion.div>

          {/* Match preview */}
          {(playerA || playerB) && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="glass-card p-4 mb-5 flex items-center justify-between gap-4"
              style={{ border: '2px solid rgba(0,245,255,0.15)' }}
            >
              <div className="flex items-center gap-3 flex-1">
                {playerA ? (
                  <>
                    <span className="text-3xl">{playerA.team.flag}</span>
                    <div>
                      <div className="pixel-text text-[10px] text-arena-cyan">{playerA.player.shortName}</div>
                      <div className="pixel-text text-[8px] text-white/30">{playerA.team.code} · OVR {playerA.player.overall}</div>
                    </div>
                  </>
                ) : <div className="pixel-text text-[9px] text-white/15">PICK AGENT 1</div>}
              </div>
              <div className="pixel-text text-arena-gold text-2xl glow-gold px-4">VS</div>
              <div className="flex items-center gap-3 flex-1 justify-end text-right">
                {playerB ? (
                  <>
                    <div>
                      <div className="pixel-text text-[10px] text-arena-purple">{playerB.player.shortName}</div>
                      <div className="pixel-text text-[8px] text-white/30">{playerB.team.code} · OVR {playerB.player.overall}</div>
                    </div>
                    <span className="text-3xl">{playerB.team.flag}</span>
                  </>
                ) : <div className="pixel-text text-[9px] text-white/15">PICK AGENT 2</div>}
              </div>
            </motion.div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-center gap-3 mb-5">
            {step === 'ready' && playerA && playerB && (
              <motion.button
                initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
                onClick={() => router.push(`/match?a=${playerA.player.id}&b=${playerB.player.id}`)}
                className="btn-gold" style={{ width: 'auto', padding: '12px 32px', fontSize: 12 }}
              >
                ⚽ KICK OFF!
              </motion.button>
            )}
            <button
              onClick={randomFill}
              className="pixel-text text-[8px] px-4 py-3 rounded"
              style={{ background: 'rgba(139,92,246,0.1)', border: '1px solid rgba(139,92,246,0.3)', color: '#c4b5fd' }}
            >
              🎲 RANDOM
            </button>
          </div>

          {/* Selection grids */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="glass-card p-4">
              <TeamGrid teams={TEAMS} selectedPlayer={playerA?.player ?? null} onSelect={handleSelectA} label="AGENT 1" labelColor="#00f5ff" />
              {step === 'selectA' && !playerA && (
                <div className="pixel-text text-[7px] text-white/15 text-center mt-3 animate-pulse tracking-widest">SELECT AGENT ↑</div>
              )}
            </div>
            <div className="glass-card p-4" style={{ opacity: !playerA ? 0.4 : 1, pointerEvents: !playerA ? 'none' : 'auto' }}>
              <TeamGrid teams={TEAMS} selectedPlayer={playerB?.player ?? null} onSelect={handleSelectB} label="AGENT 2" labelColor="#cc44ff" />
              {step === 'selectB' && !playerB && (
                <div className="pixel-text text-[7px] text-white/15 text-center mt-3 animate-pulse tracking-widest">SELECT OPPONENT ↑</div>
              )}
            </div>
          </div>

          {/* Reset */}
          {(playerA || playerB) && (
            <div className="text-center mt-5">
              <button onClick={() => { setPlayerA(null); setPlayerB(null); setStep('selectA') }}
                className="pixel-text text-[7px] text-white/15 hover:text-white/40 transition-colors tracking-widest">
                [RESET SELECTION]
              </button>
            </div>
          )}

          <div className="mt-10 text-center pixel-text text-[7px] text-white/10 tracking-[0.3em]">
            BUILT ON 0G DECENTRALIZED AI · ZERO CUP 2026
          </div>
        </div>
      </main>
    </>
  )
}
