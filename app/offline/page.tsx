'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import { Player, Team } from '@/lib/types'
import { TEAMS } from '@/lib/players-data'
import { useAccount } from '@/contexts/AccountContext'

const FLAG_CSS: Record<string, string> = {
  BRA: 'linear-gradient(90deg,#1f9e3e 0 33%,#ffdf00 33% 66%,#012169 66%)',
  FRA: 'linear-gradient(90deg,#0055a4 0 33%,#ffffff 33% 66%,#ef4135 66%)',
  GER: 'linear-gradient(#111111 0 33%,#dd0000 33% 66%,#ffce00 66%)',
  ESP: 'linear-gradient(#aa151b 0 25%,#f1bf00 25% 75%,#aa151b 75%)',
  ARG: 'linear-gradient(90deg,#6cb4ee 0 33%,#ffffff 33% 66%,#6cb4ee 66%)',
  ENG: 'linear-gradient(90deg,#f4f4f4 0 33%,#cf142b 33% 66%,#f4f4f4 66%)',
  ITA: 'linear-gradient(90deg,#008c45 0 33%,#f4f4f4 33% 66%,#cd212a 66%)',
  POR: 'linear-gradient(90deg,#006600 0 25%,#ff0000 25%)',
  NED: 'linear-gradient(#ae1c28 0 33%,#f4f4f4 33% 66%,#21468b 66%)',
  JPN: 'linear-gradient(90deg,#f4f4f4 0 40%,#bc002d 40% 60%,#f4f4f4 60%)',
  USA: 'linear-gradient(90deg,#3c3b6e 0 33%,#f4f4f4 33% 66%,#b22234 66%)',
  MEX: 'linear-gradient(90deg,#006847 0 33%,#f4f4f4 33% 66%,#ce1126 66%)',
  CRO: 'linear-gradient(#ff0000 0 50%,#f4f4f4 50%)',
  BEL: 'linear-gradient(90deg,#111111 0 33%,#fae042 33% 66%,#ed2939 66%)',
  URU: 'linear-gradient(90deg,#f4f4f4 0 33%,#0038a8 33% 66%,#f4f4f4 66%)',
  MAR: 'linear-gradient(#c1272d 0 50%,#006233 50%)',
}

function StatBar({ label, val, color }: { label: string; val: number; color: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
      <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7, color: '#6f7da0', width: 28 }}>{label}</span>
      <div style={{ flex: 1, height: 11, background: '#0a1124', border: '2px solid #060a14' }}>
        <div style={{ height: '100%', width: `${val}%`, background: `linear-gradient(${color})` }} />
      </div>
      <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: color.includes('39ff95') ? '#2dff8a' : color.includes('3ad8ff') ? '#3ad8ff' : '#ffd23d', width: 22 }}>{val}</span>
    </div>
  )
}

function AccountModal({ onRegister }: { onRegister: (name: string) => void }) {
  const [name, setName] = useState('')
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(6px)', padding: 16 }}>
      <div style={{ padding: 32, maxWidth: 360, width: '100%', textAlign: 'center', background: 'linear-gradient(#13233f,#0d1830)', border: '4px solid #060a14', boxShadow: 'inset 3px 3px 0 #2f4068, inset -3px -3px 0 #060a14' }}>
        <div style={{ fontSize: 40, marginBottom: 16 }}>⚽</div>
        <h2 style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 12, color: '#2dff8a', marginBottom: 8 }}>WELCOME</h2>
        <p style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: '#6f7da0', marginBottom: 24, lineHeight: 1.8 }}>ZERO CUP 2026<br />ENTER YOUR NAME</p>
        <input
          style={{ width: '100%', marginBottom: 16, padding: 12, fontFamily: "'Press Start 2P', monospace", fontSize: 11, textTransform: 'uppercase', textAlign: 'center', background: '#0a1124', border: '3px solid #060a14', color: '#d8e4f5', outline: 'none', boxSizing: 'border-box' }}
          placeholder="YOUR NAME" maxLength={16} value={name}
          onChange={e => setName(e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, ''))}
          onKeyDown={e => e.key === 'Enter' && name.length >= 2 && onRegister(name)}
          autoFocus
        />
        <button onClick={() => onRegister(name || 'PLAYER')} className="snes-btn" style={{ width: '100%', fontSize: 10, padding: 14 }}
          disabled={name.length < 2}>JOIN THE CUP →</button>
      </div>
    </div>
  )
}

export default function OfflineLobbyPage() {
  const router = useRouter()
  const { account, isLoaded, register } = useAccount()
  const [teamA, setTeamA] = useState<Team>(TEAMS[0])
  const [teamB, setTeamB] = useState<Team>(TEAMS[2])
  const [playerA, setPlayerA] = useState<Player | null>(null)
  const [playerB, setPlayerB] = useState<Player | null>(null)

  const selA = teamA
  const selB = teamB
  const pA = playerA ?? teamA.players[0]
  const pB = playerB ?? teamB.players[0]

  const atkA = Math.round((pA.shooting + pA.dribbling) / 2)
  const defA = Math.round(pA.physical)
  const pacA = Math.round(pA.pace)
  const atkB = Math.round((pB.shooting + pB.dribbling) / 2)
  const defB = Math.round(pB.physical)
  const pacB = Math.round(pB.pace)

  function randomize() {
    const ts = [...TEAMS].sort(() => Math.random() - 0.5)
    setTeamA(ts[0]); setTeamB(ts[1])
    setPlayerA(ts[0].players[0]); setPlayerB(ts[1].players[0])
  }

  return (
    <>
      <AnimatePresence>
        {isLoaded && !account && <AccountModal onRegister={register} />}
      </AnimatePresence>

      <div className="zc-page zc-crt">
        <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 9001, opacity: .5, backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='2' height='2'%3E%3Crect width='1' height='1' fill='%23ffffff' fill-opacity='0.05'/%3E%3Crect x='1' y='1' width='1' height='1' fill='%23ffffff' fill-opacity='0.05'/%3E%3C/svg%3E\")" }} />

        <header className="snes-header" style={{ position: 'sticky', top: 0, zIndex: 100, display: 'flex', alignItems: 'center', gap: 14, padding: '12px 18px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }} onClick={() => router.push('/')}>
            <div style={{ width: 30, height: 30, display: 'grid', placeItems: 'center', background: 'linear-gradient(#39ff95,#0fae5c)', border: '3px solid #04210f', boxShadow: 'inset 2px 2px 0 #b6ffd6, inset -2px -2px 0 #067a3e', fontSize: 16 }}>⚽</div>
            <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 13, color: '#2dff8a', textShadow: '2px 2px 0 #04210f', letterSpacing: 1 }}>ZERO CUP</span>
          </div>
          <button onClick={() => router.push('/')} className="snes-btn-sec" style={{ fontSize: 8, padding: '8px 10px' }}>◄ BACK</button>
          <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 10, color: '#ffd23d', textShadow: '2px 2px 0 #5a3a00', letterSpacing: 1 }}>QUICK PLAY</span>
          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
            <button onClick={() => router.push('/dashboard')} className="snes-btn-sec" style={{ fontSize: 8, padding: '8px 9px' }}>MY STATS</button>
            <button onClick={() => router.push('/leaderboard')} className="snes-btn-sec" style={{ fontSize: 8, padding: '8px 9px' }}>RANKINGS</button>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: '#2dff8a', border: '3px solid #060a14', background: '#0a1124', boxShadow: 'inset 2px 2px 0 #1c2a4c', padding: '7px 9px' }}>
              <span style={{ width: 8, height: 8, background: '#2dff8a', boxShadow: '0 0 8px #2dff8a', display: 'inline-block' }} />0G
            </div>
          </div>
        </header>

        <main style={{ maxWidth: 1120, margin: '0 auto', padding: '22px 18px' }}>
          {/* 0G Agent Registry banner */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14, padding: '8px 14px', background: 'rgba(2,6,24,0.9)', border: '2px solid rgba(52,211,153,0.3)', borderRadius: 4 }}>
            <span style={{ fontSize: 14 }}>⛓</span>
            <div>
              <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7, color: '#34d399', letterSpacing: 1 }}>0G AGENT REGISTRY · DECENTRALIZED AI</div>
              <div style={{ fontSize: 13, color: '#6b7fa0', marginTop: 2 }}>16 national AI agents · stats, replays and match logs stored on-chain · powered by 0G Storage + 0G AI</div>
            </div>
            <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
              <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 6, color: '#a78bfa', border: '1px solid rgba(167,139,250,0.3)', padding: '3px 6px' }}>⚡ 0G AI</div>
              <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 6, color: '#34d399', border: '1px solid rgba(52,211,153,0.3)', padding: '3px 6px' }}>⛓ LIVE</div>
            </div>
          </div>

          {/* VS comparison panel */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: 14, alignItems: 'stretch', marginBottom: 18 }}>
            {/* Home */}
            <div style={{ padding: 16, background: 'linear-gradient(#0f3322,#0c2218)', border: '4px solid #060a14', boxShadow: 'inset 3px 3px 0 #1f6b42, inset -3px -3px 0 #060a14' }}>
              <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: '#2dff8a', marginBottom: 10 }}>HOME</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                <span style={{ width: 44, height: 30, border: '3px solid #060a14', background: FLAG_CSS[selA.code] ?? '#2f4068', boxShadow: 'inset 1px 1px 0 rgba(255,255,255,.3)', display: 'inline-block', flexShrink: 0 }} />
                <div>
                  <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 13, color: '#fff' }}>{selA.code}</div>
                  <div style={{ fontSize: 17, color: '#9fb0d0' }}>{pA.shortName}</div>
                </div>
              </div>
              <div style={{ fontSize: 16, color: '#ffd23d', marginBottom: 10 }}>✦ {pA.specialMove}</div>
              <StatBar label="ATK" val={atkA} color="#39ff95,#0fae5c" />
              <StatBar label="DEF" val={defA} color="#3ad8ff,#1c7fb8" />
              <StatBar label="PAC" val={pacA} color="#ffe169,#e0a32a" />
            </div>

            {/* VS + Kick off */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, padding: '0 6px' }}>
              <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 26, color: '#ffd23d', textShadow: '3px 3px 0 #5a3a00', animation: 'zc-float 2.4s ease-in-out infinite' }}>VS</div>
              <button onClick={() => router.push(`/match?a=${pA.id}&b=${pB.id}`)} className="snes-btn" style={{ fontSize: 11, padding: '14px 14px', lineHeight: 1.4 }}>▶ KICK<br />OFF</button>
              <button onClick={randomize} className="snes-btn-sec" style={{ fontSize: 8, padding: '8px 10px' }}>🎲 RND</button>
            </div>

            {/* Away */}
            <div style={{ padding: 16, background: 'linear-gradient(#331018,#220c12)', border: '4px solid #060a14', boxShadow: 'inset 3px 3px 0 #6b1f2f, inset -3px -3px 0 #060a14' }}>
              <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: '#ff8da0', marginBottom: 10, textAlign: 'right' }}>AWAY</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12, flexDirection: 'row-reverse' }}>
                <span style={{ width: 44, height: 30, border: '3px solid #060a14', background: FLAG_CSS[selB.code] ?? '#2f4068', boxShadow: 'inset 1px 1px 0 rgba(255,255,255,.3)', display: 'inline-block', flexShrink: 0 }} />
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 13, color: '#fff' }}>{selB.code}</div>
                  <div style={{ fontSize: 17, color: '#d0a0a8' }}>{pB.shortName}</div>
                </div>
              </div>
              <div style={{ fontSize: 16, color: '#ffd23d', marginBottom: 10, textAlign: 'right' }}>{pB.specialMove} ✦</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: '#2dff8a', width: 22 }}>{atkB}</span>
                <div style={{ flex: 1, height: 11, background: '#0a1124', border: '2px solid #060a14', display: 'flex', justifyContent: 'flex-end' }}><div style={{ height: '100%', width: `${atkB}%`, background: 'linear-gradient(#39ff95,#0fae5c)' }} /></div>
                <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7, color: '#6f7da0', width: 28, textAlign: 'right' }}>ATK</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: '#3ad8ff', width: 22 }}>{defB}</span>
                <div style={{ flex: 1, height: 11, background: '#0a1124', border: '2px solid #060a14', display: 'flex', justifyContent: 'flex-end' }}><div style={{ height: '100%', width: `${defB}%`, background: 'linear-gradient(#3ad8ff,#1c7fb8)' }} /></div>
                <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7, color: '#6f7da0', width: 28, textAlign: 'right' }}>DEF</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: '#ffd23d', width: 22 }}>{pacB}</span>
                <div style={{ flex: 1, height: 11, background: '#0a1124', border: '2px solid #060a14', display: 'flex', justifyContent: 'flex-end' }}><div style={{ height: '100%', width: `${pacB}%`, background: 'linear-gradient(#ffe169,#e0a32a)' }} /></div>
                <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7, color: '#6f7da0', width: 28, textAlign: 'right' }}>PAC</span>
              </div>
            </div>
          </div>

          {/* Home squad picker */}
          <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 9, color: '#2dff8a', margin: '8px 0 10px' }}>SELECT HOME SQUAD</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(8, 1fr)', gap: 8, marginBottom: 18 }}>
            {TEAMS.map(t => (
              <div key={t.code} onClick={() => { setTeamA(t); setPlayerA(t.players[0]) }}
                style={{ cursor: 'pointer', padding: '8px 4px', textAlign: 'center', background: t.code === selA.code ? '#0f3a24' : '#0c1426', border: `3px solid ${t.code === selA.code ? '#2dff8a' : '#1c2a4c'}`, boxShadow: 'inset 1px 1px 0 rgba(255,255,255,.08)' }}>
                <span style={{ display: 'block', width: 30, height: 20, margin: '0 auto 6px', border: '2px solid #060a14', background: FLAG_CSS[t.code] ?? '#2f4068' }} />
                <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7, color: '#cfe0ff' }}>{t.code}</span>
              </div>
            ))}
          </div>

          {/* Away squad picker */}
          <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 9, color: '#ff8da0', margin: '0 0 10px' }}>SELECT AWAY SQUAD</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(8, 1fr)', gap: 8 }}>
            {TEAMS.map(t => (
              <div key={t.code} onClick={() => { setTeamB(t); setPlayerB(t.players[0]) }}
                style={{ cursor: 'pointer', padding: '8px 4px', textAlign: 'center', background: t.code === selB.code ? '#3a0f1a' : '#0c1426', border: `3px solid ${t.code === selB.code ? '#ff8da0' : '#1c2a4c'}`, boxShadow: 'inset 1px 1px 0 rgba(255,255,255,.08)' }}>
                <span style={{ display: 'block', width: 30, height: 20, margin: '0 auto 6px', border: '2px solid #060a14', background: FLAG_CSS[t.code] ?? '#2f4068' }} />
                <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7, color: '#cfe0ff' }}>{t.code}</span>
              </div>
            ))}
          </div>

          {/* Player pickers for selected teams */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginTop: 18 }}>
            {[{ team: teamA, selected: pA, setPlayer: setPlayerA, color: '#2dff8a', label: 'HOME PLAYER' },
              { team: teamB, selected: pB, setPlayer: setPlayerB, color: '#ff8da0', label: 'AWAY PLAYER' }].map(({ team, selected, setPlayer, color, label }) => (
              <div key={label} style={{ background: '#0c1426', border: '3px solid #060a14', boxShadow: 'inset 2px 2px 0 #1c2a4c' }}>
                <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7, color, padding: '8px 12px', borderBottom: '2px solid #060a14' }}>{label}</div>
                {team.players.map(p => (
                  <div key={p.id} onClick={() => setPlayer(p)}
                    style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', cursor: 'pointer', background: selected.id === p.id ? 'rgba(45,255,138,0.08)' : 'transparent', borderBottom: '1px solid #060a14' }}>
                    <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: selected.id === p.id ? color : '#6f7da0', flex: 1 }}>{p.shortName}</span>
                    <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7, color: '#ffd23d' }}>OVR {p.overall}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </main>
      </div>
    </>
  )
}
