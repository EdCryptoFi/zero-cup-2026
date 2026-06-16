'use client'

import { useRef, useEffect } from 'react'
import { drawFootballPlayer, FootballFrame, PlayerColors, CANVAS_W, CANVAS_H } from '@/lib/pixel-football'
import { Team, Player } from '@/lib/types'

interface Props {
  playerA: Player
  playerB: Player
  teamA: Team
  teamB: Team
  frameA: FootballFrame
  frameB: FootballFrame
  ballX: number
  phase: 'idle' | 'attackA' | 'attackB' | 'goalA' | 'goalB' | 'end'
}

// ── ISS-style perspective ─────────────────────────────────────────
// pitchX: -1 (left goal) … +1 (right goal)
// pitchZ: -1 (far/top)   … +1 (near/bottom)
const HY  = 0.31   // horizon Y as fraction of canvas height
const BY  = 0.83   // pitch bottom Y fraction
const FHW = 0.295  // half-width at horizon (fraction of canvas width)
const NHW = 0.492  // half-width at bottom

function proj(px: number, pz: number, W: number, H: number) {
  const t  = (pz + 1) * 0.5
  const sy = (HY + t * (BY - HY)) * H
  const hw = (FHW + t * (NHW - FHW)) * W
  const sx = W * 0.5 + px * hw
  const sc = 0.44 + t * 0.88
  return { x: sx, y: sy, sc }
}

// ── Background / sky ──────────────────────────────────────────────
function drawBg(ctx: CanvasRenderingContext2D, W: number, H: number) {
  const g = ctx.createLinearGradient(0, 0, 0, HY * H)
  g.addColorStop(0, '#03010c')
  g.addColorStop(1, '#100828')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, HY * H + 3)

  ctx.fillStyle = '#0a0620'
  ctx.fillRect(0, HY * H - 30, W, 34)

  for (let i = 0; i < 5; i++) {
    const lx = W * (0.1 + i * 0.2)
    const lg = ctx.createRadialGradient(lx, 0, 0, lx, 20, H * 0.27)
    lg.addColorStop(0, 'rgba(255,248,200,0.09)')
    lg.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = lg
    ctx.fillRect(0, 0, W, HY * H)
  }
}

// ── Green pitch trapezoid ─────────────────────────────────────────
function drawGrass(ctx: CanvasRenderingContext2D, W: number, H: number) {
  const hy = HY * H, by = BY * H
  const lf = W * (0.5 - FHW), rf = W * (0.5 + FHW)
  const ln = W * (0.5 - NHW), rn = W * (0.5 + NHW)
  const gc = ['#176b0d', '#1a7c10']
  const N = 10
  for (let s = 0; s < N; s++) {
    const x0 = s / N, x1 = (s + 1) / N
    ctx.fillStyle = gc[s % 2]
    ctx.beginPath()
    ctx.moveTo(lf + x0 * (rf - lf), hy)
    ctx.lineTo(lf + x1 * (rf - lf), hy)
    ctx.lineTo(ln + x1 * (rn - ln), by)
    ctx.lineTo(ln + x0 * (rn - ln), by)
    ctx.closePath()
    ctx.fill()
  }
  ctx.fillStyle = gc[0]
  ctx.fillRect(0, by, W, H - by)
}

// ── Pitch line helper ─────────────────────────────────────────────
function pl(
  ctx: CanvasRenderingContext2D, W: number, H: number,
  x1: number, z1: number, x2: number, z2: number,
) {
  const a = proj(x1, z1, W, H), b = proj(x2, z2, W, H)
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke()
}

// ── White lines ───────────────────────────────────────────────────
function drawLines(ctx: CanvasRenderingContext2D, W: number, H: number) {
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'
  ctx.lineWidth = Math.max(1.5, W / 280)
  pl(ctx, W, H, -1, -1,  1, -1)
  pl(ctx, W, H, -1,  1,  1,  1)
  pl(ctx, W, H, -1, -1, -1,  1)
  pl(ctx, W, H,  1, -1,  1,  1)
  pl(ctx, W, H,  0, -1,  0,  1)
  pl(ctx, W, H, -1, -.42, -.62, -.42)
  pl(ctx, W, H, -1,  .42, -.62,  .42)
  pl(ctx, W, H, -.62, -.42, -.62,  .42)
  pl(ctx, W, H,  1, -.42,  .62, -.42)
  pl(ctx, W, H,  1,  .42,  .62,  .42)
  pl(ctx, W, H,  .62, -.42,  .62,  .42)
  ctx.beginPath()
  for (let i = 0; i <= 44; i++) {
    const a = (i / 44) * Math.PI * 2
    const p = proj(Math.cos(a) * 0.19, Math.sin(a) * 0.17, W, H)
    i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)
  }
  ctx.stroke()
}

// ── Goals ─────────────────────────────────────────────────────────
function drawGoals(ctx: CanvasRenderingContext2D, W: number, H: number) {
  for (const side of [-1, 1] as const) {
    const near = proj(side, 0.15, W, H)
    const far  = proj(side, -0.15, W, H)
    const phn  = 36 * near.sc
    const phf  = 36 * far.sc

    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 4
    ctx.lineCap = 'round'

    ctx.beginPath(); ctx.moveTo(near.x, near.y); ctx.lineTo(near.x, near.y - phn); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(far.x,  far.y);  ctx.lineTo(far.x,  far.y  - phf); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(near.x, near.y - phn); ctx.lineTo(far.x, far.y - phf); ctx.stroke()

    ctx.strokeStyle = 'rgba(180,180,180,0.30)'
    ctx.lineWidth = 1
    for (let n = 1; n < 5; n++) {
      const nz  = -0.15 + n * (0.30 / 5)
      const np  = proj(side, nz, W, H)
      const nh  = phf + (phn - phf) * ((nz + 0.15) / 0.30)
      const dx  = side * n * 3.5
      ctx.beginPath(); ctx.moveTo(np.x, np.y); ctx.lineTo(np.x + dx, np.y - nh); ctx.stroke()
    }
    ctx.beginPath()
    for (let n = 0; n <= 5; n++) {
      const f  = n / 5
      const nz = -0.15 + f * 0.30
      const np = proj(side, nz, W, H)
      const nh = (phf + (phn - phf) * f) * 0.5
      const dx = side * n * 3.5
      n === 0 ? ctx.moveTo(np.x + dx, np.y - nh) : ctx.lineTo(np.x + dx, np.y - nh)
    }
    ctx.stroke()
  }
}

// ── Ball ──────────────────────────────────────────────────────────
function drawBallAt(
  ctx: CanvasRenderingContext2D, W: number, H: number,
  bx: number, bz: number, t: number, phase: string,
) {
  const { x, y, sc } = proj(bx, bz, W, H)
  const spd    = phase.startsWith('attack') ? 0.009 : 0.003
  const bounce = Math.abs(Math.sin(t * spd)) * 13 * sc
  const r      = 9 * sc

  ctx.fillStyle = 'rgba(0,0,0,0.28)'
  ctx.beginPath(); ctx.ellipse(x, y + 2, r * 1.3, r * 0.28, 0, 0, Math.PI * 2); ctx.fill()

  const by2 = y - bounce
  ctx.fillStyle = '#f0f0f0'
  ctx.beginPath(); ctx.arc(x, by2, r, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#1a1a1a'
  ctx.beginPath(); ctx.arc(x, by2, r * 0.3, 0, Math.PI * 2); ctx.fill()
  ctx.strokeStyle = '#333'; ctx.lineWidth = 0.9
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + t * 0.003
    ctx.beginPath()
    ctx.moveTo(x + Math.cos(a) * r * 0.3,  by2 + Math.sin(a) * r * 0.3)
    ctx.lineTo(x + Math.cos(a) * r * 0.86, by2 + Math.sin(a) * r * 0.86)
    ctx.stroke()
  }
  ctx.fillStyle = 'rgba(255,255,255,0.52)'
  ctx.beginPath(); ctx.arc(x - r * 0.27, by2 - r * 0.27, r * 0.21, 0, Math.PI * 2); ctx.fill()
}

// ── Main component ────────────────────────────────────────────────
export default function MatchScene2D({
  playerA, playerB, teamA, teamB, frameA, frameB, ballX, phase,
}: Props) {
  const canvasRef  = useRef<HTMLCanvasElement>(null)
  const rafRef     = useRef(0)
  const stateRef   = useRef({ ballX, frameA, frameB, phase })
  const cacheRef   = useRef<Map<string, HTMLCanvasElement>>(new Map())

  stateRef.current = { ballX, frameA, frameB, phase }

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const c = canvas  // non-null capture for closures

    const resize = () => {
      c.width  = Math.round(c.offsetWidth)  || 800
      c.height = Math.round(c.offsetHeight) || 400
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(c)

    function sprite(colors: PlayerColors, frame: FootballFrame, fl: boolean): HTMLCanvasElement {
      const key = `${colors.jersey}|${colors.shorts}|${frame}|${fl ? 1 : 0}`
      if (!cacheRef.current.has(key)) {
        const c = document.createElement('canvas')
        c.width = CANVAS_W; c.height = CANVAS_H
        drawFootballPlayer(c.getContext('2d')!, frame, colors, fl)
        cacheRef.current.set(key, c)
      }
      return cacheRef.current.get(key)!
    }

    const colA: PlayerColors = { jersey: teamA.primaryColor, shorts: teamA.secondaryColor, socks: teamA.socksColor, boots: teamA.bootColor }
    const colB: PlayerColors = { jersey: teamB.primaryColor, shorts: teamB.secondaryColor, socks: teamB.socksColor, boots: teamB.bootColor }

    const npcA: [number, number][] = [
      [-0.87,  0.00], // GK
      [-0.58, -0.54], // CB far
      [-0.58,  0.54], // CB near
      [-0.23,  0.00], // CM
    ]
    const npcB: [number, number][] = [
      [ 0.87,  0.00],
      [ 0.58,  0.54],
      [ 0.58, -0.54],
      [ 0.23,  0.00],
    ]
    const npcPlayersA = teamA.players.filter(p => p.id !== playerA.id).slice(0, 4)
    const npcPlayersB = teamB.players.filter(p => p.id !== playerB.id).slice(0, 4)

    function drawSprite(
      ctx: CanvasRenderingContext2D, W: number, H: number,
      colors: PlayerColors, frame: FootballFrame, fl: boolean,
      px: number, pz: number, isAgent: boolean, teamCol: string, t: number,
    ) {
      const { x, y, sc } = proj(px, pz, W, H)
      const sp = sprite(colors, frame, fl)
      const sw = CANVAS_W * sc * 1.95
      const sh = CANVAS_H * sc * 1.95

      ctx.fillStyle = 'rgba(0,0,0,0.20)'
      ctx.beginPath(); ctx.ellipse(x, y + 2, sw * 0.35, sh * 0.052, 0, 0, Math.PI * 2); ctx.fill()

      ctx.imageSmoothingEnabled = false
      ctx.drawImage(sp, x - sw / 2, y - sh, sw, sh)

      if (isAgent) {
        const ty = y - sh - 12 * sc + Math.sin(t * 0.0042) * 5 * sc
        const ts = 10 * sc
        ctx.fillStyle = teamCol
        ctx.beginPath(); ctx.moveTo(x, ty + ts); ctx.lineTo(x - ts, ty); ctx.lineTo(x + ts, ty); ctx.closePath(); ctx.fill()
        ctx.strokeStyle = '#ffffffcc'; ctx.lineWidth = 1; ctx.stroke()
      }
    }

    function render(t: number) {
      const ctx = c.getContext('2d')
      if (!ctx) return
      const W = c.width, H = c.height
      const { ballX: bx, frameA: fA, frameB: fB, phase: ph } = stateRef.current

      drawBg(ctx, W, H)
      drawGrass(ctx, W, H)
      drawLines(ctx, W, H)
      drawGoals(ctx, W, H)

      const agAX = ph === 'attackA' ? Math.min(-0.05 + bx * 0.55, 0.68) : -0.42
      const agBX = ph === 'attackB' ? Math.max( 0.05 + bx * 0.55, -0.68) : 0.42
      const bz   = Math.sin(t * 0.0011) * 0.10

      type D = { pz: number; fn: () => void }
      const draws: D[] = []

      npcPlayersA.forEach((_, i) => {
        if (!npcA[i]) return
        const [px, pz] = npcA[i]
        draws.push({ pz, fn: () => drawSprite(ctx, W, H, colA, 'idle', false, px, pz, false, teamA.primaryColor, t) })
      })
      npcPlayersB.forEach((_, i) => {
        if (!npcB[i]) return
        const [px, pz] = npcB[i]
        draws.push({ pz, fn: () => drawSprite(ctx, W, H, colB, 'idle', true, px, pz, false, teamB.primaryColor, t) })
      })
      draws.push({ pz: 0.10, fn: () => drawSprite(ctx, W, H, colA, fA, false, agAX, 0.10, true, teamA.primaryColor, t) })
      draws.push({ pz: -0.10, fn: () => drawSprite(ctx, W, H, colB, fB, true, agBX, -0.10, true, teamB.primaryColor, t) })
      draws.push({ pz: bz, fn: () => drawBallAt(ctx, W, H, bx * 0.74, bz, t, ph) })

      draws.sort((a, b) => a.pz - b.pz)
      draws.forEach(d => d.fn())

      rafRef.current = requestAnimationFrame(render)
    }

    rafRef.current = requestAnimationFrame(render)
    return () => { cancelAnimationFrame(rafRef.current); ro.disconnect(); }
  }, [playerA.id, playerB.id, teamA.code, teamB.code]) // re-init only when players/teams change

  return (
    <canvas
      ref={canvasRef}
      style={{ width: '100%', height: '100%', imageRendering: 'pixelated', display: 'block' }}
    />
  )
}
