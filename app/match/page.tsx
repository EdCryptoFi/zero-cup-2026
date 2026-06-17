'use client'

import { Suspense, useEffect, useState, useCallback, useRef } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import dynamic from 'next/dynamic'
import { Player, Team, MatchResult, MatchPossession, BeatKind } from '@/lib/types'
import { getPlayerById, getTeamByPlayerCode } from '@/lib/players-data'
import { runMatch, buildAttackTimeline, Tactic } from '@/lib/match-engine'
import { FootballFrame, PlayerColors, drawPortrait, PORTRAIT_W, PORTRAIT_H } from '@/lib/pixel-football'
import { useAccount } from '@/contexts/AccountContext'
import { recordMatchForAgents, MatchAward } from '@/lib/account'
import { sound } from '@/lib/sound'
import Confetti from '@/components/Confetti'
import { shareResultCard } from '@/lib/result-card'
import ZeroGFeed, { zgEmit } from '@/components/ZeroGFeed'
import type { RandomEvent } from '@/components/RandomEventOverlay'

const Pitch = dynamic(() => import('@/components/Match/PitchTopDown'), { ssr: false })
const MatchIntroCinematic = dynamic(() => import('@/components/MatchIntroCinematic'), { ssr: false })
const RandomEventOverlay = dynamic(() => import('@/components/RandomEventOverlay'), { ssr: false })

function sleep(ms: number) { return new Promise(r => setTimeout(r, ms)) }
function pad(n: number) { return n.toString().padStart(2, '0') }

// Derived defensive rating (Player has no DEF stat)
function defOf(p: Player) {
  const base = p.physical * 0.55 + (p.position === 'DEF' ? 32 : p.position === 'MID' ? 16 : 2)
  return Math.max(28, Math.min(95, Math.round(base)))
}

const TICKER = ['PIXEL SPORTS', 'AI BY 0G', 'ZERO CUP 2026', 'GOL A GOL', '16 BITS SOCCER']

// ── Ticker tabs ────────────────────────────────────────────────────
function TickerTabs() {
  const items = [...TICKER, ...TICKER]
  return (
    <div className="h-[30px] overflow-hidden bg-[#04081e] flex items-center select-none border-y border-[#1b2f6b]">
      <div className="ticker-track flex items-stretch h-full">
        {items.map((text, i) => (
          <span
            key={i}
            className="pixel-text text-[9px] tracking-widest px-5 flex items-center h-full border-r border-[#0a1336]"
            style={{ color: i % 5 === 0 ? '#ffd000' : '#9fb4ff' }}
          >
            <span className="opacity-40 mr-2">.</span>{text}
          </span>
        ))}
      </div>
    </div>
  )
}

// ── Portrait ───────────────────────────────────────────────────────
function PortraitCanvas({ colors, num }: { colors: PlayerColors; num: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = canvasRef.current; if (!c) return
    const ctx = c.getContext('2d'); if (!ctx) return
    drawPortrait(ctx, colors)
  }, [colors])
  return (
    <div className="relative flex-shrink-0">
      <canvas
        ref={canvasRef} width={PORTRAIT_W} height={PORTRAIT_H}
        className="rounded border border-white/15"
        style={{ imageRendering: 'pixelated', width: 56, height: 56 }}
      />
      <div
        className="absolute -bottom-1 -left-1 pixel-text text-[7px] px-1 py-0.5 rounded-sm"
        style={{ background: colors.jersey, color: '#000', border: '1px solid rgba(0,0,0,0.3)' }}
      >
        {num}
      </div>
    </div>
  )
}

// ── Mini-map ───────────────────────────────────────────────────────
function MiniMap({ phase }: { phase: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = canvasRef.current; if (!c) return
    const ctx = c.getContext('2d')!; const W = 122, H = 70
    ctx.clearRect(0, 0, W, H)
    ctx.fillStyle = '#0c2a10'; ctx.fillRect(0, 0, W, H)
    ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 1
    ctx.strokeRect(5, 5, W - 10, H - 10)
    ctx.beginPath(); ctx.moveTo(W / 2, 5); ctx.lineTo(W / 2, H - 5); ctx.stroke()
    ctx.beginPath(); ctx.arc(W / 2, H / 2, 11, 0, Math.PI * 2); ctx.stroke()
    const aA = phase === 'attackA' || phase === 'goalA'
    const aB = phase === 'attackB' || phase === 'goalB'
    const posA = [[aA ? 60 : 30, 35], [16, 35], [34, 20], [34, 50], [46, 30]]
    const posB = [[aB ? 62 : 92, 35], [106, 35], [88, 20], [88, 50], [76, 40]]
    for (const [x, y] of posA) { ctx.fillStyle = '#34d0ff'; ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill() }
    for (const [x, y] of posB) { ctx.fillStyle = '#ff5470'; ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill() }
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(W / 2, H / 2, 1.6, 0, Math.PI * 2); ctx.fill()
  }, [phase])
  return <canvas ref={canvasRef} width={122} height={70} className="rounded" style={{ imageRendering: 'pixelated' }} />
}

// ── Stat row ───────────────────────────────────────────────────────
function StatRow({ p, align }: { p: Player; align: 'left' | 'right' }) {
  const stats = [
    { k: 'PAC', v: p.pace }, { k: 'SHO', v: p.shooting }, { k: 'PAS', v: p.passing },
    { k: 'DRI', v: p.dribbling }, { k: 'DEF', v: defOf(p) }, { k: 'PHY', v: p.physical },
  ]
  const col = (v: number) => v >= 90 ? '#FFD700' : v >= 80 ? '#34d399' : v >= 60 ? '#cbd5e1' : '#ef6e6e'
  return (
    <div className={`grid grid-cols-6 gap-2 ${align === 'right' ? 'text-right' : ''}`}>
      {stats.map(({ k, v }) => (
        <div key={k} className="text-center">
          <div className="pixel-text text-[7px] text-white/30">{k}</div>
          <div className="pixel-text text-[11px] font-bold" style={{ color: col(v) }}>{v}</div>
        </div>
      ))}
    </div>
  )
}

// ── ON THE BALL panel (with xG ring) ───────────────────────────────
function OnBallPanel({ minute, half, chance, kind, label, color }: {
  minute: number; half: string; chance: number; kind: BeatKind; label: string; color: string
}) {
  const R = 36, CIRC = 2 * Math.PI * R
  const c = Math.max(0, Math.min(100, chance))
  const ringColor = kind === 'goal' ? '#34d399'
    : kind === 'miss' || kind === 'save' || kind === 'dribble_fail' ? '#ef5350'
    : c >= 70 ? '#34d399' : c >= 45 ? '#ffd000' : c >= 25 ? '#ff9d2e' : '#ef5350'
  return (
    <div
      className="rounded-xl px-6 py-4"
      style={{ background: 'rgba(4,8,24,0.90)', border: `2px solid ${color}55`, boxShadow: `0 0 32px ${color}33`, backdropFilter: 'blur(10px)', minWidth: 300 }}
    >
      <div className="pixel-text text-[10px] tracking-widest mb-3" style={{ color }}>▸ ON THE BALL</div>
      <div className="flex items-center gap-5">
        <div className="relative flex-shrink-0" style={{ width: 82, height: 82 }}>
          <svg width="82" height="82" viewBox="0 0 82 82" style={{ transform: 'rotate(-90deg)' }}>
            <circle cx="41" cy="41" r={R} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="8" />
            <motion.circle cx="41" cy="41" r={R} fill="none" stroke={ringColor} strokeWidth="8" strokeLinecap="round"
              strokeDasharray={CIRC} animate={{ strokeDashoffset: CIRC * (1 - c / 100), stroke: ringColor }} transition={{ duration: 0.4 }} />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="pixel-text leading-none" style={{ fontSize: 20, color: ringColor }}>{Math.round(c)}</span>
            <span className="pixel-text leading-none mt-1" style={{ fontSize: 8, color: '#ffffff55' }}>xG%</span>
          </div>
        </div>
        <div>
          <div className="pixel-text text-arena-gold" style={{ fontSize: 28 }}>{minute}&apos;</div>
          <div className="pixel-text text-white/40" style={{ fontSize: 11 }}>{half}</div>
        </div>
      </div>
      <motion.div key={label} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
        className="text-white/80 mt-3 leading-snug uppercase font-semibold" style={{ fontSize: 15 }}>
        {label}
      </motion.div>
    </div>
  )
}

// ── Main ───────────────────────────────────────────────────────────
function MatchContent() {
  const router = useRouter()
  const params = useSearchParams()
  const { recordMatch } = useAccount()

  const [playerA, setPlayerA] = useState<Player | null>(null)
  const [playerB, setPlayerB] = useState<Player | null>(null)
  const [teamA, setTeamA] = useState<Team | null>(null)
  const [teamB, setTeamB] = useState<Team | null>(null)
  const [result, setResult] = useState<MatchResult | null>(null)
  const [currentIdx, setCurrentIdx] = useState(-1)
  const [narratives, setNarratives] = useState<Record<number, string>>({})
  const [scoreA, setScoreA] = useState(0)
  const [scoreB, setScoreB] = useState(0)
  const [frameA, setFrameA] = useState<FootballFrame>('idle')
  const [frameB, setFrameB] = useState<FootballFrame>('idle')
  const [ballX, setBallX] = useState(0)
  const [phase, setPhase] = useState<'idle' | 'attackA' | 'attackB' | 'goalA' | 'goalB' | 'end'>('idle')
  const [goalFlash, setGoalFlash] = useState<'A' | 'B' | null>(null)
  const [matchPhase, setMatchPhase] = useState<'loading' | 'intro' | 'playing' | 'result'>('loading')
  const [goalChance, setGoalChance] = useState(0)
  const [beatKind, setBeatKind] = useState<BeatKind>('receive')
  const [beatLabel, setBeatLabel] = useState('')
  const [attackingSide, setAttackingSide] = useState<'A' | 'B' | null>(null)
  const [ogHash, setOgHash] = useState<string | null>(null)
  const [award, setAward] = useState<MatchAward | null>(null)
  const [clock, setClock] = useState(0)
  const [speed, setSpeed] = useState(1)
  const [paused, setPaused] = useState(false)
  const [tactic, setTactic] = useState<Tactic>('balanced')
  const [goalBursts, setGoalBursts] = useState(0)
  const [muted, setMuted] = useState(false)
  const [ret, setRet] = useState<string | null>(null)
  const [showCinematic, setShowCinematic] = useState(true)
  const [randomEvent, setRandomEvent] = useState<RandomEvent | null>(null)
  const [randomEventCoins, setRandomEventCoins] = useState(30)
  const [showBackConfirm, setShowBackConfirm] = useState(false)

  useEffect(() => { setMuted(sound.isMuted()) }, [])

  const runningRef = useRef(false)
  const speedRef = useRef(1)
  const pausedRef = useRef(false)
  const meSideRef = useRef<'A' | 'B'>('A')
  speedRef.current = speed
  pausedRef.current = paused

  useEffect(() => {
    setRet(params.get('ret'))
    // Shared online match (from a game room): play the result both players share.
    if (params.get('shared') === '1') {
      try {
        const raw = sessionStorage.getItem('zc_shared_result')
        if (raw) {
          const r = JSON.parse(raw) as MatchResult
          meSideRef.current = sessionStorage.getItem('zc_shared_me') === 'B' ? 'B' : 'A'
          setPlayerA(r.playerA); setPlayerB(r.playerB); setTeamA(r.teamA); setTeamB(r.teamB)
          setResult(r); setMatchPhase('intro')
          return
        }
      } catch { /* fall through */ }
      router.push('/rooms'); return
    }

    const aId = params.get('a'); const bId = params.get('b')
    if (!aId || !bId) { router.push('/offline'); return }
    const pA = getPlayerById(aId); const pB = getPlayerById(bId)
    if (!pA || !pB) { router.push('/offline'); return }
    const tA = getTeamByPlayerCode(pA.teamCode); const tB = getTeamByPlayerCode(pB.teamCode)
    if (!tA || !tB) { router.push('/offline'); return }
    setPlayerA(pA); setPlayerB(pB); setTeamA(tA); setTeamB(tB)
    setResult(runMatch(pA, tA, pB, tB))
    setMatchPhase('intro')
  }, [params, router])

  // Match clock
  useEffect(() => {
    if (matchPhase !== 'playing') return
    const id = setInterval(() => { if (!pausedRef.current) setClock(c => c + 1) }, 1000 / Math.max(1, speedRef.current))
    return () => clearInterval(id)
  }, [matchPhase, speed])

  const fetchNarrative = useCallback(async (possession: MatchPossession, pA: Player, pB: Player) => {
    try {
      zgEmit({ type: 'ai', status: 'pending', message: 'generating commentary...' })
      const res = await fetch('/api/match', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ possession, playerA: pA, playerB: pB }),
      })
      const narrative = (await res.json()).narrative ?? '...'
      zgEmit({ type: 'ai', status: 'done', message: narrative.slice(0, 52) + (narrative.length > 52 ? '…' : '') })
      return narrative
    } catch {
      zgEmit({ type: 'ai', status: 'error', message: 'commentary unavailable' })
      return 'The crowd roars!'
    }
  }, [])

  // Pausable, speed-scaled sleep
  const gameSleep = useCallback(async (ms: number) => {
    const target = ms / Math.max(1, speedRef.current)
    let elapsed = 0
    while (elapsed < target) {
      while (pausedRef.current) await sleep(100)
      await sleep(40); elapsed += 40
    }
  }, [])

  const progToBallX = (prog: number, isA: boolean) =>
    isA ? Math.min(-0.35 + prog * 1.32, 0.95) : Math.max(0.35 - prog * 1.32, -0.95)

  const startMatch = useCallback(async () => {
    if (!playerA || !playerB || !teamA || !teamB || runningRef.current) return
    runningRef.current = true

    // 40% chance of a random event cancelling the match (raised for testing)
    if (Math.random() < 0.40) {
      const events: RandomEvent[] = ['dog', 'rain']
      const ev = events[Math.floor(Math.random() * events.length)]
      const coins = 20 + Math.floor(Math.random() * 20)
      setRandomEventCoins(coins)
      setRandomEvent(ev)
      sound.stopIntro()
      return
    }

    // Offline: recompute with the chosen tactic. Shared (online room): use the
    // preloaded shared result so both players see the same game.
    const isShared = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('shared') === '1'
    const liveResult = isShared && result ? result : runMatch(playerA, teamA, playerB, teamB, { tacticA: tactic })
    setResult(liveResult)

    sound.stopIntro(); sound.resume(); sound.whistle(); sound.crowdStart()
    setMatchPhase('playing')
    let sa = 0; let sb = 0

    for (let i = 0; i < liveResult.possessions.length; i++) {
      const p = liveResult.possessions[i]
      const isA = p.attackerId === playerA.id
      setCurrentIdx(i)
      setAttackingSide(isA ? 'A' : 'B')
      const narrativePromise = fetchNarrative(p, playerA, playerB)
      const beats = buildAttackTimeline(p, isA ? playerA : playerB)

      for (const beat of beats) {
        setBeatKind(beat.kind); setBeatLabel(beat.label)
        setGoalChance(beat.goalChance); setBallX(progToBallX(beat.prog, isA))
        const isGoal = beat.kind === 'goal'
        if (beat.kind === 'shot') sound.kick()
        if (isGoal) {
          sound.goal(); setGoalBursts(b => b + 1)
          setPhase(isA ? 'goalA' : 'goalB')
          setFrameA(isA ? 'celebrate' : 'fall'); setFrameB(isA ? 'fall' : 'celebrate')
          if (isA) { sa++; setScoreA(sa) } else { sb++; setScoreB(sb) }
          setGoalFlash(isA ? 'A' : 'B')
        } else {
          if (beat.kind === 'save') sound.save()
          if (beat.kind === 'miss') sound.miss()
          setPhase(isA ? 'attackA' : 'attackB')
          setFrameA(isA ? beat.frame : 'idle'); setFrameB(isA ? 'idle' : beat.frame)
        }
        await gameSleep(beat.durationMs)
        if (isGoal) setGoalFlash(null)
      }

      const narrative = await narrativePromise
      setNarratives(prev => ({ ...prev, [i]: narrative }))
      setPhase('idle'); setFrameA('idle'); setFrameB('idle')
      setBallX(0); setAttackingSide(null); setGoalChance(0)
      await gameSleep(650)
    }

    sound.crowdStop(); sound.whistle()
    recordMatchForAgents(liveResult)
    const meId = meSideRef.current === 'B' ? playerB.id : playerA.id
    setAward(recordMatch(liveResult, meId))

    if (ret === 'tournament') {
      try {
        sessionStorage.setItem('zc_tournament_result', JSON.stringify({
          youWon: liveResult.winnerId === playerA.id,
          youScore: liveResult.scoreA, oppScore: liveResult.scoreB,
        }))
      } catch { /* ignore */ }
    }

    setPhase('end'); setMatchPhase('result')

    try {
      zgEmit({ type: 'storage', status: 'pending', message: 'uploading agent log to 0G...' })
      const res = await fetch('/api/replay', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ result: { ...liveResult, aiNarratives: narratives } }),
      })
      const data = await res.json()
      if (data?.rootHash) {
        setOgHash(data.rootHash)
        zgEmit({ type: 'storage', status: 'done', message: `agent log stored: ${data.rootHash.slice(0,10)}…` })
      } else {
        zgEmit({ type: 'storage', status: 'error', message: 'storage unavailable' })
      }
    } catch {
      zgEmit({ type: 'storage', status: 'error', message: 'storage unavailable' })
    }
  }, [result, playerA, playerB, teamA, teamB, tactic, ret, fetchNarrative, recordMatch, gameSleep])

  if (!playerA || !playerB || !teamA || !teamB) {
    return <div className="h-screen flex items-center justify-center"><div className="pixel-text text-arena-cyan animate-pulse">LOADING...</div></div>
  }

  const colorsA: PlayerColors = { jersey: teamA.primaryColor, shorts: teamA.secondaryColor, socks: teamA.socksColor, boots: teamA.bootColor }
  const colorsB: PlayerColors = { jersey: teamB.primaryColor, shorts: teamB.secondaryColor, socks: teamB.socksColor, boots: teamB.bootColor }
  const total = result?.possessions.length ?? 10
  const minute = Math.min(90, Math.round(((Math.max(0, currentIdx) + 1) / total) * 90))
  const half = minute < 45 ? '1ST HALF' : '2ND HALF'
  const currentPossession = currentIdx >= 0 && result ? result.possessions[currentIdx] : null
  const winner = matchPhase === 'result' && result
    ? (result.winnerId === playerA.id ? { player: playerA, team: teamA } : { player: playerB, team: teamB })
    : null

  return (
    <main className="h-screen flex flex-col bg-[#02030a] overflow-hidden">
      {/* ── Pre-match cinematic ── */}
      {showCinematic && teamA && teamB && (
        <MatchIntroCinematic
          flagA={teamA.flag} flagB={teamB.flag}
          nameA={playerA?.shortName ?? teamA.code} nameB={playerB?.shortName ?? teamB.code}
          onComplete={() => setShowCinematic(false)}
        />
      )}

      {/* ── Random event overlay ── */}
      {randomEvent && teamA && teamB && (
        <RandomEventOverlay
          type={randomEvent} flagA={teamA.flag} flagB={teamB.flag}
          coinsEarned={randomEventCoins}
          onComplete={() => {
            setRandomEvent(null)
            runningRef.current = false
            router.push(ret === 'tournament' ? '/tournament' : '/')
          }}
        />
      )}

      {/* ── Back confirm dialog ── */}
      {showBackConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
          <div className="glass-card p-8 text-center max-w-sm mx-4" style={{ border: '2px solid #ef4444' }}>
            <div className="text-4xl mb-4">⚠️</div>
            <div className="pixel-text text-[10px] text-[#ef4444] mb-2">LEAVE MATCH?</div>
            <div className="pixel-text text-[8px] text-white/50 mb-6 leading-relaxed">
              THE MATCH WILL BE CANCELLED<br />AND PROGRESS WILL BE LOST
            </div>
            <div className="flex gap-3 justify-center">
              <button onClick={() => setShowBackConfirm(false)} className="snes-btn-sec pixel-text text-[9px] px-4 py-2">
                KEEP PLAYING
              </button>
              <button
                onClick={() => { runningRef.current = false; router.push(ret === 'tournament' ? '/tournament' : '/') }}
                className="pixel-text text-[9px] px-4 py-2 rounded"
                style={{ background: 'rgba(239,68,68,0.2)', border: '2px solid #ef4444', color: '#f87171' }}
              >
                LEAVE ANYWAY
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Scoreboard ── */}
      <div className="flex items-stretch gap-2 px-2 pt-2 flex-shrink-0">
        {/* Back button */}
        <button
          onClick={() => matchPhase === 'playing' ? setShowBackConfirm(true) : router.push(ret === 'tournament' ? '/tournament' : '/')}
          className="flex-shrink-0 pixel-text text-[8px] px-2 py-1 rounded self-center"
          style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.35)', color: '#f87171' }}
          title="Voltar"
        >◄ BACK</button>
        {/* Team A */}
        <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0 px-2 sm:px-4 py-2 rounded-md" style={{ background: '#070b1c', border: '2px solid #1b2f6b' }}>
          <span className="text-2xl sm:text-3xl flex-shrink-0">{teamA.flag}</span>
          <div className="min-w-0">
            <div className="pixel-text text-[10px] sm:text-[13px] font-bold text-white tracking-wider truncate">{playerA.shortName.toUpperCase()}</div>
            <div className="pixel-text text-[7px] text-white/35 tracking-widest mt-0.5 hidden sm:block">{teamA.name.toUpperCase()}</div>
          </div>
        </div>
        {/* Score + clock */}
        <div className="flex flex-col items-center justify-center px-3 sm:px-7 py-1 rounded-md flex-shrink-0" style={{ background: '#070b1c', border: '2px solid #1b2f6b' }}>
          <div className="flex items-center gap-2 sm:gap-4">
            <span className="pixel-text text-2xl sm:text-3xl font-bold" style={{ color: '#34d0ff', textShadow: '0 0 12px #34d0ff66' }}>{scoreA}</span>
            <span className="pixel-text text-white/20 text-lg sm:text-xl">-</span>
            <span className="pixel-text text-2xl sm:text-3xl font-bold" style={{ color: '#c46bff', textShadow: '0 0 12px #c46bff66' }}>{scoreB}</span>
          </div>
          {matchPhase === 'playing' && (
            <div className="pixel-text text-[8px] text-white/45 mt-1">{minute}:{pad(clock % 60)}</div>
          )}
        </div>
        {/* Team B */}
        <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0 px-2 sm:px-4 py-2 rounded-md justify-end text-right" style={{ background: '#070b1c', border: '2px solid #1b2f6b' }}>
          <div className="min-w-0">
            <div className="pixel-text text-[10px] sm:text-[13px] font-bold text-white tracking-wider truncate">{playerB.shortName.toUpperCase()}</div>
            <div className="pixel-text text-[7px] text-white/35 tracking-widest mt-0.5 hidden sm:block">{teamB.name.toUpperCase()}</div>
          </div>
          <span className="text-2xl sm:text-3xl flex-shrink-0">{teamB.flag}</span>
        </div>
      </div>

      {/* ── Ticker ── */}
      <div className="px-2 pt-1 flex-shrink-0"><TickerTabs /></div>

      {/* ── TACTIC bar (only during intro) ── */}
      <AnimatePresence>
        {matchPhase === 'intro' && (
          <motion.div
            initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
            className="mx-2 mt-1 flex-shrink-0 flex items-center justify-between gap-3 px-5 py-3 rounded-md zc-tactic-glow"
            style={{ background: 'linear-gradient(90deg,#0d1a3a,#091226)', border: '2px solid #34d0ff' }}
          >
            <div>
              <div className="pixel-text text-[11px] text-arena-cyan tracking-widest font-bold">CHOOSE YOUR TACTIC</div>
              <div className="pixel-text text-[8px] text-white/35 mt-0.5">
                {tactic === 'attack' ? '⚡ More goal chances, more risk' : tactic === 'defense' ? '🛡 Harder to concede, less attack' : '⚖ Balanced — equal chance'}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {(['attack', 'balanced', 'defense'] as Tactic[]).map(t => (
                <button key={t} onClick={() => { setTactic(t); sound.ui() }}
                  className="pixel-text text-[11px] px-5 py-2.5 rounded-md font-bold transition-all"
                  style={{
                    background: tactic === t
                      ? t === 'attack' ? 'rgba(255,80,80,0.22)' : t === 'defense' ? 'rgba(40,120,255,0.22)' : 'rgba(0,245,255,0.16)'
                      : 'rgba(255,255,255,0.04)',
                    border: `2px solid ${tactic === t ? (t === 'attack' ? '#ff5050' : t === 'defense' ? '#4488ff' : '#34d0ff') : 'rgba(255,255,255,0.12)'}`,
                    color: tactic === t ? (t === 'attack' ? '#ff7070' : t === 'defense' ? '#6699ff' : '#34d0ff') : '#94a3b8',
                    boxShadow: tactic === t ? `0 0 14px ${t === 'attack' ? '#ff505044' : t === 'defense' ? '#4488ff44' : '#34d0ff33'}` : 'none',
                  }}
                >
                  {t === 'attack' ? '⚡ ATK' : t === 'defense' ? '🛡 DEF' : '⚖ BAL'}
                </button>
              ))}
              <button onClick={startMatch} className="btn-gold pixel-text text-[12px] ml-2" style={{ width: 'auto', padding: '10px 28px', fontSize: 13 }}>
                ⚽ KICK OFF!
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Pitch — constrained to ~80% of remaining space ── */}
      <div className="relative min-h-0 mx-2 mt-1 rounded-md overflow-hidden" style={{ border: '2px solid #122046', flex: '1 1 0', maxHeight: '58vh' }}>
        <Pitch
          playerA={playerA} playerB={playerB} teamA={teamA} teamB={teamB}
          frameA={frameA} frameB={frameB} ballX={ballX} phase={phase} kind={beatKind}
        />

        <Confetti trigger={goalBursts} />
        <ZeroGFeed />

        {/* ON THE BALL panel — top LEFT corner */}
        <AnimatePresence>
          {matchPhase === 'playing' && attackingSide && (
            <motion.div
              initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }}
              className="absolute top-3 left-3 z-20"
            >
              <OnBallPanel
                minute={minute} half={half} chance={goalChance} kind={beatKind} label={beatLabel}
                color={attackingSide === 'A' ? '#34d0ff' : '#c46bff'}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Goal flash */}
        <AnimatePresence>
          {goalFlash && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="absolute inset-0 flex items-center justify-center pointer-events-none" style={{ background: 'rgba(255,215,0,0.12)' }}>
              <div className="pixel-text text-6xl glow-gold text-arena-gold animate-pulse">GOOAL!</div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Result overlay */}
        {matchPhase === 'result' && winner && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/65">
            <motion.div initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }}
              className="glass-card p-8 text-center max-w-xs mx-4" style={{ border: `2px solid ${winner.team.primaryColor}` }}>
              <div className="text-5xl mb-3">{winner.team.flag}</div>
              <div className="pixel-text text-[9px] text-white/30 mb-1">WINNER</div>
              <div className="pixel-text text-xl mb-1" style={{ color: winner.team.primaryColor, textShadow: `0 0 20px ${winner.team.primaryColor}` }}>
                {winner.player.shortName}
              </div>
              <div className="pixel-text text-arena-gold text-3xl glow-gold mb-4">{result?.scoreA} — {result?.scoreB}</div>

              {/* ZC Coins earned */}
              {award && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mb-4">
                  <div className="pixel-text text-[13px] text-arena-gold">🪙 +{award.coins} ZC</div>
                  <div className="pixel-text text-[7px] text-white/35 mt-1">+{award.points} SEASON PTS</div>
                  {award.bonuses.map((b, i) => (
                    <div key={i} className="pixel-text text-[7px] text-emerald-300/80 mt-1">★ {b}</div>
                  ))}
                </motion.div>
              )}

              {/* ── Match Report (for judges + on-chain log) ── */}
              {result && (() => {
                const goals = result.possessions.filter(p => p.scored)
                const topNarr = Object.values(narratives).filter(Boolean).slice(0, 3)
                const shots = result.possessions.filter(p => p.plays.some(pl => pl.label.toLowerCase().includes('shot') || pl.label.toLowerCase().includes('goal'))).length
                const possA = result.possessions.filter(p => p.attackerId === playerA.id).length
                const possTotal = result.possessions.length
                return (
                  <details className="mb-4 text-left" style={{ background: 'rgba(0,15,40,0.7)', border: '1px solid #1b3066', borderRadius: 4, padding: '8px 10px' }}>
                    <summary className="pixel-text text-[7px] text-arena-cyan cursor-pointer select-none">📋 MATCH REPORT</summary>
                    <div className="mt-3 space-y-2">
                      <div className="pixel-text text-[6px] text-white/40">
                        {playerA.shortName} {result.scoreA} — {result.scoreB} {playerB.shortName} · {possTotal} POSSESSIONS · {shots} SHOTS
                      </div>
                      <div className="pixel-text text-[6px] text-white/30">
                        POSSESSION: {playerA.shortName} {Math.round(possA/possTotal*100)}% / {playerB.shortName} {Math.round((1-possA/possTotal)*100)}%
                      </div>
                      {goals.length > 0 && (
                        <div className="space-y-1">
                          <div className="pixel-text text-[6px] text-arena-gold">GOALS</div>
                          {goals.map((p, i) => {
                            const scorer = p.attackerId === playerA.id ? playerA : playerB
                            const min = Math.round(((result.possessions.indexOf(p)+1)/possTotal)*90)
                            return <div key={i} className="pixel-text text-[6px] text-emerald-300">⚽ {min}&apos; {scorer.shortName} ({scorer.teamCode})</div>
                          })}
                        </div>
                      )}
                      {topNarr.length > 0 && (
                        <div className="space-y-1">
                          <div className="pixel-text text-[6px] text-arena-cyan">🤖 0G AI HIGHLIGHTS</div>
                          {topNarr.map((n, i) => (
                            <div key={i} className="text-[10px] text-white/45 italic leading-tight">&ldquo;{n}&rdquo;</div>
                          ))}
                        </div>
                      )}
                      {ogHash && (
                        <div className="pixel-text text-[6px] text-emerald-400/70">⛓ ON-CHAIN: {ogHash.slice(0,14)}…</div>
                      )}
                    </div>
                  </details>
                )
              })()}

              <div className="mb-4">
                {ogHash ? (
                  <div className="leading-relaxed" title={ogHash}>
                    <div className="pixel-text text-[7px] text-emerald-300/80">⛓ AGENT LOG · ON-CHAIN</div>
                    <div className="pixel-text text-[7px] text-white/30 mb-2">{ogHash.slice(0, 10)}…{ogHash.slice(-6)}</div>
                    <div className="flex gap-1.5 justify-center flex-wrap">
                      <button
                        onClick={() => { try { navigator.clipboard.writeText(`${location.origin}/replay?hash=${ogHash}`); sound.ui() } catch {} }}
                        className="pixel-text text-[6px] px-2 py-1 rounded"
                        style={{ background: 'rgba(52,211,153,0.1)', border: '1px solid rgba(52,211,153,0.3)', color: '#6ee7b7' }}
                      >
                        📋 COPY LINK
                      </button>
                      <a
                        href={`https://chainscan-galileo.0g.ai/tx/${ogHash}`}
                        target="_blank" rel="noopener noreferrer"
                        className="pixel-text text-[6px] px-2 py-1 rounded"
                        style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.3)', color: '#a78bfa', textDecoration: 'none' }}
                      >
                        🔍 VERIFY ON 0G
                      </a>
                    </div>
                  </div>
                ) : <div className="pixel-text text-[7px] text-white/20">SAVING REPLAY TO 0G…</div>}
              </div>
              <div className="flex gap-2 justify-center flex-wrap">
                {ret === 'tournament' ? (
                  <button onClick={() => router.push('/tournament')} className="btn-gold pixel-text text-[8px]" style={{ width: 'auto', padding: '10px 18px' }}>🏆 BACK TO CUP</button>
                ) : (
                  <>
                    <button onClick={() => router.push('/offline')} className="btn-primary pixel-text text-[8px]">← LOBBY</button>
                    <button onClick={() => { runningRef.current = false; window.location.reload() }}
                      className="btn-gold pixel-text text-[8px]" style={{ width: 'auto', padding: '10px 18px' }}>⚽ REMATCH</button>
                  </>
                )}
              </div>
              {result && (
                <button onClick={() => result && shareResultCard(result)}
                  className="pixel-text text-[8px] mt-3 px-4 py-2 rounded mx-auto"
                  style={{ background: 'rgba(139,92,246,0.12)', border: '1px solid rgba(139,92,246,0.4)', color: '#c4b5fd' }}>
                  📤 SHARE RESULT CARD
                </button>
              )}
            </motion.div>
          </div>
        )}
      </div>

      {/* ── Commentary bar ── */}
      <div className="px-2 pt-1 flex-shrink-0">
        <div className="rounded-md px-5 py-3 flex items-center gap-3" style={{ background: '#070b1c', border: '2px solid #1b2f6b', minHeight: 72 }}>
          <span className="pixel-text text-arena-gold flex-shrink-0" style={{ fontSize: 22 }}>&gt;&gt;</span>
          <AnimatePresence mode="wait">
            <motion.div key={currentIdx + (matchPhase === 'playing' ? 'p' : 'i')}
              initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="text-white/85 leading-snug" style={{ fontSize: 34 }}>
              {matchPhase === 'intro' ? 'OFFLINE · AGENT vs AGENT — PRESS KICK OFF'
                : narratives[currentIdx] ?? currentPossession?.plays.map(p => p.label).join(' → ') ?? 'Match in progress...'}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* ── Bottom HUD ── */}
      <div className="flex items-stretch gap-2 px-2 py-2 flex-shrink-0">
        {/* Player A card */}
        <div className="flex items-center gap-3 flex-1 px-3 py-2.5 rounded-md" style={{ background: '#070b1c', border: '2px solid #1b2f6b' }}>
          <PortraitCanvas colors={colorsA} num={7} />
          <div className="flex-1 min-w-0">
            <div className="pixel-text font-bold text-[12px] text-arena-cyan truncate">{playerA.shortName}</div>
            <div className="pixel-text text-[7px] text-white/35 mb-2">{playerA.position} · {playerA.specialMove.toUpperCase()}</div>
            <div className="hidden sm:block"><StatRow p={playerA} align="left" /></div>
          </div>
        </div>

        {/* Center: minimap */}
        <div className="hidden md:flex flex-col items-center justify-center px-3 py-2 rounded-md flex-shrink-0" style={{ background: '#070b1c', border: '2px solid #1b2f6b' }}>
          <div className="pixel-text text-[7px] text-arena-gold tracking-widest mb-1">MINI MAP</div>
          <MiniMap phase={phase} />
          <div className="pixel-text text-[6px] text-white/30 mt-1">
            {matchPhase === 'intro' ? 'READY' : matchPhase === 'result' ? 'FULL TIME' : 'MATCH IN PROGRESS...'}
          </div>
        </div>

        {/* Player B card */}
        <div className="flex items-center gap-3 flex-1 px-3 py-2.5 rounded-md flex-row-reverse text-right" style={{ background: '#070b1c', border: '2px solid #1b2f6b' }}>
          <PortraitCanvas colors={colorsB} num={10} />
          <div className="flex-1 min-w-0">
            <div className="pixel-text font-bold text-[12px] text-arena-purple truncate">{playerB.shortName}</div>
            <div className="pixel-text text-[7px] text-white/35 mb-2">{playerB.position} · {playerB.specialMove.toUpperCase()}</div>
            <div className="hidden sm:block"><StatRow p={playerB} align="right" /></div>
          </div>
        </div>
      </div>

      {/* ── Bottom control bar ── */}
      <div className="flex items-center gap-2 sm:gap-3 px-3 sm:px-4 py-2 flex-shrink-0 bg-[#04060f] border-t border-[#142046]">
        <div className="pixel-text text-[8px] text-white/45 hidden sm:flex items-center gap-2">🏟 PIXEL STADIUM</div>
        <div className="pixel-text text-[8px] text-white/30 hidden md:flex items-center gap-2">☀ CLEAR 24°C</div>
        <button
          onClick={() => { setMuted(sound.toggleMute()) }}
          className="pixel-text text-[10px] px-2.5 py-1.5 rounded"
          style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.12)', color: '#cbd5e1' }}
        >
          {muted ? '🔇' : '🔊'}
        </button>
        <div className="flex-1" />

        {matchPhase === 'intro' && (
          <button onClick={startMatch} className="btn-gold pixel-text text-[9px]" style={{ width: 'auto', padding: '8px 18px' }}>
            ⚽ KICK OFF!
          </button>
        )}
        {matchPhase === 'playing' && (
          <>
            <button onClick={() => setSpeed(s => (s >= 3 ? 1 : s + 1))} className="pixel-text text-[9px] px-3 py-1.5 rounded"
              style={{ background: 'rgba(255,215,0,0.08)', border: '1px solid rgba(255,215,0,0.3)', color: '#ffd000' }}>{speed}x</button>
            <button onClick={() => setPaused(p => !p)} className="pixel-text text-[10px] px-3 py-1.5 rounded"
              style={{ background: 'rgba(0,245,255,0.08)', border: '1px solid rgba(0,245,255,0.3)', color: '#34d0ff' }}>{paused ? '▶' : '❚❚'}</button>
          </>
        )}
        {matchPhase === 'result' && (
          <button onClick={() => router.push('/offline')} className="pixel-text text-[8px] px-3 py-1.5 rounded"
            style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.12)', color: '#cbd5e1' }}>← LOBBY</button>
        )}
      </div>
    </main>
  )
}

export default function MatchPage() {
  return (
    <Suspense fallback={<div className="h-screen flex items-center justify-center bg-black"><div className="pixel-text text-arena-cyan animate-pulse">ENTERING PITCH...</div></div>}>
      <MatchContent />
    </Suspense>
  )
}
