'use client'

import { useRef, useEffect } from 'react'
import { drawFootballPlayer, FootballFrame, PlayerColors, CANVAS_W, CANVAS_H } from '@/lib/pixel-football'
import { Team, Player } from '@/lib/types'

// ── Optional PNG sprite-sheet support ────────────────────────────
// If /assets/players.json + the referenced PNG exist, the engine renders
// real sprite frames instead of the built-in procedural pixel art.
// When the files are absent (the default), nothing changes — it falls back
// to drawFootballPlayer(). See public/assets/README.md for the format.
interface SpriteManifest {
  image: string
  cols: number
  rows: number
  frameW: number
  frameH: number
  scale?: number
  tint?: boolean
  frames: Record<string, number>
}
interface LoadedSheet { img: HTMLImageElement; m: SpriteManifest }

function hexToRgb(hex: string): [number, number, number] | null {
  if (!hex || hex[0] !== '#' || hex.length < 7) return null
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]
}

// ── Player animation controller ──────────────────────────────────
// The match engine sets discrete poses per beat; we interpolate between them
// using the in-between (tween) frames so transitions read smoothly, and run a
// continuous multi-frame loop while carrying the ball instead of a hard 2-frame
// toggle.
type AnimState = { prev: string; target: string; t0: number }
const RUN_SET = new Set(['run0', 'run1', 'dribble0', 'dribble1'])
const RUN_CYCLE = ['run0', 'run0_run1', 'run1', 'run0_run1']
function isRunFrame(f: string) { return RUN_SET.has(f) }
function chooseTween(from: string, to: string): string | null {
  if (to === 'shoot') return 'run1_shoot'
  if (to === 'celebrate') return 'shoot_celebrate'
  if (to === 'fall') return (from.startsWith('run') || from.startsWith('dribble')) ? 'run1_fall' : from === 'shoot' ? 'shoot_fall' : 'idle_fall'
  if (to === 'idle') return from === 'celebrate' ? 'celebrate_idle' : from === 'fall' ? 'fall_idle' : null
  if (isRunFrame(to)) return from === 'idle' ? 'idle_run0' : null
  return null
}
// Returns the frame key to actually draw for an agent this tick.
function agentFrame(st: AnimState, target: string, t: number, hasSheet: boolean): string {
  if (!hasSheet) return target                  // procedural art has no tween frames
  if (st.target !== target) { st.prev = st.target; st.target = target; st.t0 = t }
  if (isRunFrame(target)) return RUN_CYCLE[Math.floor(t / 190) % RUN_CYCLE.length]
  const tw = chooseTween(st.prev, target)
  if (tw && t - st.t0 < 260) return tw          // tween, then hold the pose
  return target
}

// ── Caramel street dog (procedural pixel sprite) ─────────────────
// Drawn on the grass apron outside the pitch; feet sit at (cx, cy).
// `face` = 1 faces right, -1 faces left. Legs trot and the tail wags.
function drawCaramelDog(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number, t: number, face: number) {
  // Shadow (unflipped, on the ground)
  ctx.fillStyle = 'rgba(0,0,0,0.26)'
  ctx.beginPath(); ctx.ellipse(cx, cy, s * 16, s * 4, 0, 0, Math.PI * 2); ctx.fill()

  ctx.save()
  ctx.translate(cx, cy)
  ctx.scale(face, 1)
  ctx.imageSmoothingEnabled = false

  const body = '#C68642', hi = '#D9A05B', dk = '#9C6B2E', snout = '#A0522D', dark = '#140a02'
  const trot = s * 2
  const a = Math.sin(t * 0.035), b = Math.sin(t * 0.035 + Math.PI)

  // Legs (two synced pairs trotting)
  ctx.fillStyle = dk
  ctx.fillRect(-11 * s, -7 * s, 3.2 * s, 7 * s + a * trot)
  ctx.fillRect(6 * s, -7 * s, 3.2 * s, 7 * s + a * trot)
  ctx.fillRect(-5 * s, -7 * s, 3.2 * s, 7 * s + b * trot)
  ctx.fillRect(11 * s, -7 * s, 3.2 * s, 7 * s + b * trot)

  // Tail (wagging)
  ctx.save()
  ctx.translate(-13 * s, -16 * s)
  ctx.rotate((-40 + Math.sin(t * 0.09) * 16) * Math.PI / 180)
  ctx.fillStyle = dk
  ctx.fillRect(0, -9 * s, 3.4 * s, 10 * s)
  ctx.restore()

  // Body + highlight
  ctx.fillStyle = body; ctx.fillRect(-14 * s, -21 * s, 27 * s, 14 * s)
  ctx.fillStyle = hi;   ctx.fillRect(-12 * s, -20 * s, 23 * s, 4 * s)

  // Head, ear, snout, nose, eye
  ctx.fillStyle = body; ctx.fillRect(9 * s, -27 * s, 15 * s, 15 * s)
  ctx.fillStyle = dk;   ctx.fillRect(10 * s, -30 * s, 5 * s, 7 * s)
  ctx.fillStyle = snout; ctx.fillRect(20 * s, -21 * s, 8 * s, 7 * s)
  ctx.fillStyle = dark; ctx.fillRect(26 * s, -20 * s, 3 * s, 3 * s)
  ctx.fillStyle = dark; ctx.fillRect(16 * s, -23 * s, 2.4 * s, 2.4 * s)

  ctx.restore()
}

// ── Optional PNG sprite for the dog (replaces the procedural one) ──
interface DogManifest { image: string; cols: number; rows: number; frameW: number; frameH: number; frames: Record<string, number>; walkCycle?: string[] }
let _dog: { img: HTMLImageElement; m: DogManifest } | null = null
let _dogTried = false
function loadDogSheet() {
  if (_dog || _dogTried) return
  _dogTried = true
  fetch('/assets/dog.json')
    .then(r => (r.ok ? r.json() : null))
    .then((m: DogManifest | null) => {
      if (!m || !m.frames) return
      const img = new Image()
      img.onload = () => { _dog = { img, m } }
      img.src = m.image || '/assets/dog.png'
    })
    .catch(() => {})
}
// Draw an atlas frame for the dog: feet anchored at (cx, cy), sized to targetH,
// mirrored when facing left.
function drawDogSheet(ctx: CanvasRenderingContext2D, cx: number, cy: number, targetH: number, face: number, key: string) {
  const { img, m } = _dog!
  const idx = m.frames[key] ?? m.frames.stand ?? 0
  const sx = (idx % m.cols) * m.frameW
  const sy = Math.floor(idx / m.cols) * m.frameH
  const dh = targetH
  const dw = dh * (m.frameW / m.frameH)
  ctx.fillStyle = 'rgba(0,0,0,0.26)'
  ctx.beginPath(); ctx.ellipse(cx, cy, dw * 0.30, dh * 0.07, 0, 0, Math.PI * 2); ctx.fill()
  ctx.save()
  ctx.imageSmoothingEnabled = false
  ctx.translate(cx, cy)
  ctx.scale(face, 1)
  ctx.drawImage(img, sx, sy, m.frameW, m.frameH, -dw / 2, -dh, dw, dh)
  ctx.restore()
}

// ── Optional PNG sprite for goalkeepers ──────────────────────────
// `idleH` = pixel height of the idle pose inside the (taller) cell, so the
// keeper can be scaled to match outfield players regardless of the catch pose.
interface GkManifest { image: string; cols: number; rows: number; frameW: number; frameH: number; idleH: number; frames: Record<string, number>; concede?: string[] }
let _gk: { img: HTMLImageElement; m: GkManifest } | null = null
let _gkTried = false
function loadGkSheet() {
  if (_gk || _gkTried) return
  _gkTried = true
  fetch('/assets/gk.json')
    .then(r => (r.ok ? r.json() : null))
    .then((m: GkManifest | null) => {
      if (!m || !m.frames) return
      const img = new Image()
      img.onload = () => { _gk = { img, m } }
      img.src = m.image || '/assets/gk.png'
    })
    .catch(() => {})
}
// Pick the keeper pose from the match phase: saves on a shot, sprawls when beaten.
function gkKey(isA: boolean, phase: string, kind: string | undefined, concedeMs: number, t: number): string {
  const defending = isA ? (phase === 'attackB' || phase === 'goalB') : (phase === 'attackA' || phase === 'goalA')
  if (!defending) return 'idle'
  const conceded = isA ? phase === 'goalB' : phase === 'goalA'
  if (conceded) {
    // Dejection sequence after letting one in (fall → ground → knees → upset)
    return concedeMs < 250 ? 'fall_back'
         : concedeMs < 800 ? 'on_ground'
         : concedeMs < 1250 ? 'down_on_knees'
         : 'upset'
  }
  if (kind === 'shot') return Math.floor(t / 450) % 2 === 0 ? 'dive_left' : 'dive_right'  // lunge to save
  if (kind === 'save') return 'catch_high'   // held it
  if (kind === 'miss') return 'look_back'     // watches it go wide
  return 'idle'
}
function drawGkSheet(ctx: CanvasRenderingContext2D, cx: number, cy: number, idleTargetH: number, face: number, key: string) {
  const { img, m } = _gk!
  const idx = m.frames[key] ?? 0
  const sx = (idx % m.cols) * m.frameW
  const sy = Math.floor(idx / m.cols) * m.frameH
  const dh = idleTargetH * (m.frameH / m.idleH)   // scale the whole cell so idle == target
  const dw = dh * (m.frameW / m.frameH)
  ctx.fillStyle = 'rgba(0,0,0,0.30)'
  ctx.beginPath(); ctx.ellipse(cx, cy, (idleTargetH) * 0.22, idleTargetH * 0.05, 0, 0, Math.PI * 2); ctx.fill()
  ctx.save()
  ctx.imageSmoothingEnabled = false
  ctx.translate(cx, cy)
  ctx.scale(face, 1)
  ctx.drawImage(img, sx, sy, m.frameW, m.frameH, -dw / 2, -dh, dw, dh)
  ctx.restore()
}

// Module-level singleton so the sheet loads once across mounts/re-renders.
let _sheet: LoadedSheet | null = null
let _sheetTried = false
function loadSpriteSheet(onReady: () => void) {
  if (_sheet) { onReady(); return }
  if (_sheetTried) return
  _sheetTried = true
  fetch('/assets/players.json')
    .then(r => (r.ok ? r.json() : null))
    .then((m: SpriteManifest | null) => {
      if (!m || !m.frames) return
      const img = new Image()
      img.onload = () => { _sheet = { img, m }; onReady() }
      img.onerror = () => {}
      img.src = m.image || '/assets/players.png'
    })
    .catch(() => {})
}

interface Props {
  playerA: Player
  playerB: Player
  teamA: Team
  teamB: Team
  frameA: FootballFrame
  frameB: FootballFrame
  ballX: number
  phase: 'idle' | 'attackA' | 'attackB' | 'goalA' | 'goalB' | 'end'
  kind?: string
}

// ── Perspective: moderate foreshortening, closer to ISS style ───────
const HY  = 0.13   // far edge Y — pushed down 20% for zoomed-out look
const BY  = 0.88   // near edge Y — pulled up 20%
const FHW = 0.29   // far half-width — 20% narrower
const NHW = 0.43   // near half-width — 20% narrower

function proj(px: number, pz: number, W: number, H: number) {
  const t  = (pz + 1) * 0.5
  const sy = (HY + t * (BY - HY)) * H
  const hw = (FHW + t * (NHW - FHW)) * W
  const sx = W * 0.5 + px * hw
  const sc = 0.62 + t * 0.54   // scale: 0.62 far → 1.16 near (gentler zoom)
  return { x: sx, y: sy, sc }
}

// ── Deterministic hash for stable crowd colors (no per-frame flicker) ──
function h2(x: number, y: number): number {
  return Math.abs(Math.sin(x * 127.1 + y * 311.7) * 43758.5453) % 1
}

// ── Stadium stands + crowd ─────────────────────────────────────────
function drawStadium(ctx: CanvasRenderingContext2D, W: number, H: number, t: number) {
  const hy = HY * H

  // Night sky
  const sky = ctx.createLinearGradient(0, 0, 0, hy)
  sky.addColorStop(0, '#03060f')
  sky.addColorStop(1, '#0a1428')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, W, hy)

  // Stadium roof strip
  ctx.fillStyle = '#12172b'
  ctx.fillRect(0, 0, W, hy * 0.10)

  // Floodlights — 2 cones from top corners
  for (const lx of [W * 0.07, W * 0.93]) {
    const lg = ctx.createRadialGradient(lx, 0, 0, lx, hy * 0.5, W * 0.38)
    lg.addColorStop(0, 'rgba(255,245,200,0.28)')
    lg.addColorStop(0.35, 'rgba(255,240,180,0.07)')
    lg.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = lg
    ctx.fillRect(0, 0, W, hy)
  }

  // Crowd tiers
  const TIERS = 5
  const palette = ['#e63946','#2196f3','#ff9800','#4caf50','#9c27b0','#ffffff','#ffeb3b','#00bcd4','#f44336','#3f51b5','#ff5722','#009688']
  for (let tier = 0; tier < TIERS; tier++) {
    const y0 = hy * (0.10 + tier / TIERS * 0.82)
    const y1 = hy * (0.10 + (tier + 1) / TIERS * 0.82)
    // Tier row background
    ctx.fillStyle = `hsl(225,22%,${8 + tier * 3}%)`
    ctx.fillRect(0, y0, W, y1 - y0)
    // Two sub-rows of crowd dots
    const dh = Math.max(2, (y1 - y0) * 0.46)
    const dw = dh * 0.72
    const sp = dw + 1.8
    for (let row = 0; row < 2; row++) {
      const dy = y0 + (y1 - y0) * (0.06 + row * 0.48)
      const ox = row % 2 === 0 ? 0 : sp * 0.5
      for (let xi = 0; xi * sp < W + sp; xi++) {
        if (h2(xi + tier * 31, row + tier * 17) < 0.10) continue
        const dx = xi * sp + ox
        const ci = Math.floor(h2(xi * 3 + tier * 2, row * 7 + tier * 13) * palette.length)
        // Shirt
        ctx.fillStyle = palette[ci]
        ctx.fillRect(dx, dy, dw, dh)
        // Tiny head above the shirt (skin / hair) → reads as a person, not a dot
        ctx.fillStyle = h2(xi * 5 + tier, row * 3 + 9) > 0.5 ? '#d8a982' : '#7a4e2e'
        ctx.fillRect(dx + dw * 0.2, dy - dh * 0.42, dw * 0.6, dh * 0.42)
        // Mexican-wave sweep: a band of brightness travelling across the stands
        const wave = Math.sin((dx / W) * Math.PI * 2 - t * 0.0016 + tier * 0.5)
        if (wave > 0.6) {
          ctx.fillStyle = `rgba(255,255,255,${(wave - 0.6) * 0.5})`
          ctx.fillRect(dx, dy - dh * 0.42, dw, dh * 1.42)
        }
      }
    }
  }

  // Ad boards at pitch edge
  const bh = Math.max(4, hy * 0.055)
  const boards = ['#e63946','#2196f3','#ff9800','#4caf50','#9c27b0','#e63946','#2196f3','#ff9800']
  const bw = W / boards.length
  boards.forEach((c, i) => {
    ctx.fillStyle = c
    ctx.fillRect(i * bw, hy - bh, bw - 1, bh)
    ctx.fillStyle = 'rgba(255,255,255,0.35)'
    ctx.fillRect(i * bw + 4, hy - bh + 1, bw - 9, 1)
  })
}

// ── Sponsor boards on outer grass ─────────────────────────────────
const SPONSORS = [
  { name: '0G NETWORK', color: '#6b21a8', text: '#e9d5ff' },
  { name: '0G STORAGE', color: '#166534', text: '#86efac' },
  { name: '0G AI',      color: '#1e3a8a', text: '#93c5fd' },
  { name: 'ZERO CUP',  color: '#92400e', text: '#fcd34d' },
  { name: '0G COMPUTE', color: '#0e7490', text: '#67e8f9' },
  { name: '0G CHAIN',  color: '#4c1d95', text: '#c4b5fd' },
]

function drawOuterGrass(ctx: CanvasRenderingContext2D, W: number, H: number) {
  const hy = HY * H, by = BY * H
  const lf = W * (0.5 - FHW), rf = W * (0.5 + FHW)
  const ln = W * (0.5 - NHW), rn = W * (0.5 + NHW)

  // Outer grass fill (full width, pitch-level area)
  ctx.fillStyle = '#1a580d'
  ctx.fillRect(0, hy, W, by - hy)

  // Below near edge
  ctx.fillStyle = '#133f09'
  ctx.fillRect(0, by, W, H - by)

  // Left side outer strip (between stadium wall and pitch left line)
  ctx.fillStyle = '#1a580d'
  ctx.beginPath()
  ctx.moveTo(0, hy); ctx.lineTo(lf, hy); ctx.lineTo(ln, by); ctx.lineTo(0, by)
  ctx.closePath(); ctx.fill()

  // Right side outer strip
  ctx.beginPath()
  ctx.moveTo(rf, hy); ctx.lineTo(W, hy); ctx.lineTo(W, by); ctx.lineTo(rn, by)
  ctx.closePath(); ctx.fill()

  // ── Sponsor boards: near side (foreground, most visible) ────────
  const boardH = Math.max(14, (H - by) * 0.60)
  const bw = W / SPONSORS.length
  SPONSORS.forEach((sp, i) => {
    ctx.fillStyle = sp.color
    ctx.fillRect(i * bw + 1, by + 2, bw - 2, boardH)
    const fSz = Math.max(5, Math.min(boardH * 0.40, 14))
    ctx.font = `bold ${fSz}px 'Press Start 2P', monospace`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = sp.text
    ctx.shadowColor = sp.text; ctx.shadowBlur = 4
    ctx.fillText(sp.name, i * bw + bw / 2, by + 2 + boardH / 2)
    ctx.shadowBlur = 0
  })

  // ── Sponsor boards: far side (behind pitch, small) ────────────────
  const farH = Math.max(6, hy * 0.055)
  const farBw = W / SPONSORS.length
  SPONSORS.forEach((sp, i) => {
    const rev = SPONSORS[(SPONSORS.length - 1 - i) % SPONSORS.length]
    ctx.fillStyle = rev.color
    ctx.fillRect(i * farBw + 1, hy - farH - 1, farBw - 2, farH)
    const ffSz = Math.max(3, farH * 0.50)
    ctx.font = `bold ${ffSz}px 'Press Start 2P', monospace`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = rev.text
    ctx.fillText(rev.name, i * farBw + farBw / 2, hy - farH / 2 - 1)
  })
}

// ── Grass ──────────────────────────────────────────────────────────
function drawGrass(ctx: CanvasRenderingContext2D, W: number, H: number) {
  const hy = HY * H, by = BY * H
  const lf = W * (0.5 - FHW), rf = W * (0.5 + FHW)
  const ln = W * (0.5 - NHW), rn = W * (0.5 + NHW)

  // Alternating stripes — vivid ISS-style green (ONLY within pitch boundary)
  const gc = ['#329424', '#267a19']
  const N = 16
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

  // Sharp stripe borders
  ctx.strokeStyle = 'rgba(0,0,0,0.12)'
  ctx.lineWidth = 1
  for (let s = 0; s <= N; s++) {
    const x0 = s / N
    const fx = lf + x0 * (rf - lf)
    const nx = ln + x0 * (rn - ln)
    ctx.beginPath(); ctx.moveTo(fx, hy); ctx.lineTo(nx, by); ctx.stroke()
  }

  // Depth gradient (over pitch only)
  const vg = ctx.createLinearGradient(0, hy, 0, by)
  vg.addColorStop(0,    'rgba(0,0,0,0.38)')
  vg.addColorStop(0.25, 'rgba(0,0,0,0.10)')
  vg.addColorStop(0.7,  'rgba(0,0,0,0)')
  vg.addColorStop(1,    'rgba(0,20,0,0.06)')
  ctx.fillStyle = vg
  ctx.beginPath()
  ctx.moveTo(lf, hy); ctx.lineTo(rf, hy); ctx.lineTo(rn, by); ctx.lineTo(ln, by)
  ctx.closePath(); ctx.fill()

  // Side vignette
  const eg = ctx.createLinearGradient(0, 0, W, 0)
  eg.addColorStop(0,    'rgba(0,0,0,0.45)')
  eg.addColorStop(0.06, 'rgba(0,0,0,0)')
  eg.addColorStop(0.94, 'rgba(0,0,0,0)')
  eg.addColorStop(1,    'rgba(0,0,0,0.45)')
  ctx.fillStyle = eg
  ctx.fillRect(0, hy, W, H - hy)
}

// ── Lines ──────────────────────────────────────────────────────────
function pl(ctx: CanvasRenderingContext2D, W: number, H: number,
  x1: number, z1: number, x2: number, z2: number) {
  const a = proj(x1, z1, W, H), b = proj(x2, z2, W, H)
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke()
}

function drawLines(ctx: CanvasRenderingContext2D, W: number, H: number) {
  ctx.strokeStyle = 'rgba(255,255,255,0.88)'
  ctx.lineWidth = Math.max(1.5, W / 300)
  // Boundary
  pl(ctx, W, H, -1,-1,  1,-1)
  pl(ctx, W, H, -1, 1,  1, 1)
  pl(ctx, W, H, -1,-1, -1, 1)
  pl(ctx, W, H,  1,-1,  1, 1)
  // Halfway
  pl(ctx, W, H,  0,-1,  0, 1)
  // Penalty boxes
  pl(ctx, W, H, -1,-.46, -.64,-.46)
  pl(ctx, W, H, -1, .46, -.64, .46)
  pl(ctx, W, H, -.64,-.46, -.64, .46)
  pl(ctx, W, H,  1,-.46,  .64,-.46)
  pl(ctx, W, H,  1, .46,  .64, .46)
  pl(ctx, W, H,  .64,-.46,  .64, .46)
  // Six-yard boxes
  pl(ctx, W, H, -1,-.20, -.86,-.20)
  pl(ctx, W, H, -1, .20, -.86, .20)
  pl(ctx, W, H, -.86,-.20, -.86, .20)
  pl(ctx, W, H,  1,-.20,  .86,-.20)
  pl(ctx, W, H,  1, .20,  .86, .20)
  pl(ctx, W, H,  .86,-.20,  .86, .20)
  // Center circle
  ctx.beginPath()
  for (let i = 0; i <= 56; i++) {
    const a = (i / 56) * Math.PI * 2
    const p = proj(Math.cos(a) * 0.155, Math.sin(a) * 0.30, W, H)
    i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)
  }
  ctx.stroke()
  const cs = proj(0, 0, W, H)
  ctx.fillStyle = 'rgba(255,255,255,0.85)'
  ctx.beginPath(); ctx.arc(cs.x, cs.y, 2.5 * cs.sc, 0, Math.PI * 2); ctx.fill()
  // Penalty spots
  const psL = proj(-0.80, 0, W, H)
  const psR = proj( 0.80, 0, W, H)
  ctx.beginPath(); ctx.arc(psL.x, psL.y, 2 * psL.sc, 0, Math.PI * 2); ctx.fill()
  ctx.beginPath(); ctx.arc(psR.x, psR.y, 2 * psR.sc, 0, Math.PI * 2); ctx.fill()
}

// ── Goals: proper 3D standing goal (vertical posts + crossbar + net) ──
function drawGoals(ctx: CanvasRenderingContext2D, W: number, H: number, litLeft: boolean, litRight: boolean) {
  const GZ = 0.155  // half-goal width (pitch z-axis)
  const GD = 0.08   // goal depth beyond end line

  for (const side of [-1, 1] as const) {
    const lit = side < 0 ? litLeft : litRight
    const ox  = side               // goal line x
    const bx  = side * (1 + GD)   // back of goal x

    // Ground-level projected corners
    const fL = proj(ox, -GZ, W, H)   // front-left post base
    const fR = proj(ox,  GZ, W, H)   // front-right post base
    const bL = proj(bx, -GZ, W, H)   // back-left base
    const bR = proj(bx,  GZ, W, H)   // back-right base

    // Post height in screen pixels — scaled by perspective
    const scF = (fL.sc + fR.sc) / 2
    const scB = (bL.sc + bR.sc) / 2
    // Goal height matches player sprite height: CANVAS_H * scale * sprite-multiplier
    const GH  = CANVAS_H * scF * 0.65
    const GHB = CANVAS_H * scB * 0.65

    // TOP of posts
    const fLt = { x: fL.x, y: fL.y - GH  }
    const fRt = { x: fR.x, y: fR.y - GH  }
    const bLt = { x: bL.x, y: bL.y - GHB }
    const bRt = { x: bR.x, y: bR.y - GHB }

    const netFill  = lit ? 'rgba(60,255,140,0.18)' : 'rgba(200,215,255,0.07)'
    const netStroke = lit ? 'rgba(100,255,170,0.30)' : 'rgba(200,200,220,0.18)'

    // ── Net faces (back, sides, top, ground) ──
    ctx.fillStyle = netFill

    // Back face
    ctx.beginPath()
    ctx.moveTo(bLt.x, bLt.y); ctx.lineTo(bRt.x, bRt.y)
    ctx.lineTo(bR.x,  bR.y ); ctx.lineTo(bL.x,  bL.y )
    ctx.closePath(); ctx.fill()

    // Left side face
    ctx.beginPath()
    ctx.moveTo(fLt.x, fLt.y); ctx.lineTo(bLt.x, bLt.y)
    ctx.lineTo(bL.x,  bL.y ); ctx.lineTo(fL.x,  fL.y )
    ctx.closePath(); ctx.fill()

    // Right side face
    ctx.beginPath()
    ctx.moveTo(fRt.x, fRt.y); ctx.lineTo(bRt.x, bRt.y)
    ctx.lineTo(bR.x,  bR.y ); ctx.lineTo(fR.x,  fR.y )
    ctx.closePath(); ctx.fill()

    // Top face (roof of net)
    ctx.beginPath()
    ctx.moveTo(fLt.x, fLt.y); ctx.lineTo(fRt.x, fRt.y)
    ctx.lineTo(bRt.x, bRt.y); ctx.lineTo(bLt.x, bLt.y)
    ctx.closePath(); ctx.fill()

    // Ground face (floor of net)
    ctx.fillStyle = lit ? 'rgba(40,200,110,0.12)' : 'rgba(180,200,240,0.05)'
    ctx.beginPath()
    ctx.moveTo(fL.x, fL.y); ctx.lineTo(fR.x, fR.y)
    ctx.lineTo(bR.x, bR.y); ctx.lineTo(bL.x, bL.y)
    ctx.closePath(); ctx.fill()

    // ── Net line detail (sparse, not checkered) ──
    ctx.strokeStyle = netStroke
    ctx.lineWidth = 0.8

    // Vertical lines on back face
    for (let n = 1; n < 3; n++) {
      const f = n / 3
      const mx = bL.x  + (bR.x  - bL.x ) * f
      const myt = bLt.y + (bRt.y - bLt.y) * f
      const myb = bL.y  + (bR.y  - bL.y ) * f
      ctx.beginPath(); ctx.moveTo(mx, myt); ctx.lineTo(mx, myb); ctx.stroke()
    }
    // Horizontal line on back face (halfway up)
    const hbLx = bL.x,  hbLy = bL.y  + (bLt.y - bL.y)  * 0.5
    const hbRx = bR.x,  hbRy = bR.y  + (bRt.y - bR.y)  * 0.5
    ctx.beginPath(); ctx.moveTo(hbLx, hbLy); ctx.lineTo(hbRx, hbRy); ctx.stroke()

    // Diagonal lines on side faces (gives net feel without checkered look)
    // Left side
    ctx.beginPath(); ctx.moveTo(fLt.x, fLt.y); ctx.lineTo(bL.x, bL.y); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(fL.x, fL.y);   ctx.lineTo(bLt.x, bLt.y); ctx.stroke()
    // Right side
    ctx.beginPath(); ctx.moveTo(fRt.x, fRt.y); ctx.lineTo(bR.x, bR.y); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(fR.x, fR.y);   ctx.lineTo(bRt.x, bRt.y); ctx.stroke()

    // ── Goal frame: posts + crossbar ──
    const postCol = lit ? '#90ffc0' : '#ffffff'
    ctx.lineCap = 'round'

    // Left vertical post
    ctx.strokeStyle = postCol; ctx.lineWidth = Math.max(2.5, 3.5 * scF)
    ctx.beginPath(); ctx.moveTo(fL.x, fL.y); ctx.lineTo(fLt.x, fLt.y); ctx.stroke()
    // Right vertical post
    ctx.beginPath(); ctx.moveTo(fR.x, fR.y); ctx.lineTo(fRt.x, fRt.y); ctx.stroke()
    // Crossbar
    ctx.beginPath(); ctx.moveTo(fLt.x, fLt.y); ctx.lineTo(fRt.x, fRt.y); ctx.stroke()

    // Back posts (thinner, faded)
    ctx.strokeStyle = lit ? 'rgba(120,255,180,0.65)' : 'rgba(200,210,240,0.55)'
    ctx.lineWidth = Math.max(1.5, 2 * scB)
    ctx.beginPath(); ctx.moveTo(bL.x, bL.y); ctx.lineTo(bLt.x, bLt.y); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(bR.x, bR.y); ctx.lineTo(bRt.x, bRt.y); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(bLt.x, bLt.y); ctx.lineTo(bRt.x, bRt.y); ctx.stroke()

    // Side bars (top of posts → back)
    ctx.strokeStyle = lit ? 'rgba(100,255,165,0.60)' : 'rgba(200,205,235,0.50)'
    ctx.lineWidth = Math.max(1.5, 2 * scF)
    ctx.beginPath(); ctx.moveTo(fLt.x, fLt.y); ctx.lineTo(bLt.x, bLt.y); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(fRt.x, fRt.y); ctx.lineTo(bRt.x, bRt.y); ctx.stroke()

    // Goal-line ground segment (white, matches pitch lines)
    ctx.strokeStyle = 'rgba(255,255,255,0.88)'
    ctx.lineWidth = Math.max(1.5, W / 300)
    ctx.beginPath(); ctx.moveTo(fL.x, fL.y); ctx.lineTo(fR.x, fR.y); ctx.stroke()

    // ── Celebration glow when lit ──
    if (lit) {
      const cx = (fL.x + fR.x) / 2
      const cy = (fLt.y + fRt.y) / 2
      const r  = GH * 2.2
      const rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, r)
      rg.addColorStop(0, 'rgba(60,255,140,0.38)')
      rg.addColorStop(0.5,'rgba(30,200,100,0.14)')
      rg.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = rg
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill()
    }
  }
}

// ── Ball ───────────────────────────────────────────────────────────
function drawBallAt(ctx: CanvasRenderingContext2D, W: number, H: number,
  bx: number, bz: number, t: number, kind?: string) {
  const { x, y, sc } = proj(bx, bz, W, H)
  const spd = kind === 'shot' ? 0.018 : 0.008
  const bounce = Math.abs(Math.sin(t * spd)) * 10 * sc
  const r = 7.5 * sc

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.32)'
  ctx.beginPath(); ctx.ellipse(x, y + 2, r * 1.4, r * 0.3, 0, 0, Math.PI * 2); ctx.fill()

  const by = y - bounce
  const bg = ctx.createRadialGradient(x - r * 0.3, by - r * 0.35, r * 0.05, x, by, r)
  bg.addColorStop(0, '#ffffff')
  bg.addColorStop(0.55, '#e4e4e4')
  bg.addColorStop(1, '#aaaaaa')
  ctx.fillStyle = bg
  ctx.beginPath(); ctx.arc(x, by, r, 0, Math.PI * 2); ctx.fill()

  // Patches
  ctx.fillStyle = '#1e1e1e'
  ctx.beginPath(); ctx.arc(x, by, r * 0.30, 0, Math.PI * 2); ctx.fill()
  ctx.strokeStyle = '#2a2a2a'; ctx.lineWidth = 0.8
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + t * 0.004
    ctx.beginPath()
    ctx.moveTo(x + Math.cos(a) * r * 0.30, by + Math.sin(a) * r * 0.30)
    ctx.lineTo(x + Math.cos(a) * r * 0.85, by + Math.sin(a) * r * 0.85)
    ctx.stroke()
  }
  // Specular highlight
  ctx.fillStyle = 'rgba(255,255,255,0.60)'
  ctx.beginPath(); ctx.arc(x - r * 0.28, by - r * 0.30, r * 0.22, 0, Math.PI * 2); ctx.fill()
}

// ── Formation ──────────────────────────────────────────────────────
type Slot = [number, number]
function formation(isA: boolean, phase: string, bpx: number): Slot[] {
  const own = isA ? -1 : 1
  const gk: Slot = [own * 0.84, 0]
  const atk = isA ? (phase === 'attackA' || phase === 'goalA') : (phase === 'attackB' || phase === 'goalB')
  const def = isA ? (phase === 'attackB' || phase === 'goalB') : (phase === 'attackA' || phase === 'goalA')
  const dir = isA ? 1 : -1

  if (atk) {
    return [[bpx - dir * 0.06, 0.12], gk, [dir * 0.05, -0.62], [dir * 0.05, 0.64], [bpx - dir * 0.36, -0.30]]
  }
  if (def) {
    const px = isA
      ? Math.max(Math.min(bpx + 0.14, -0.22), -0.90)
      : Math.min(Math.max(bpx - 0.14,  0.22),  0.90)
    return [[own * 0.50, 0.10], gk, [px, -0.28], [own * 0.58, 0.52], [own * 0.40, -0.56]]
  }
  return [[own * 0.28, 0.10], gk, [own * 0.62, -0.56], [own * 0.62, 0.56], [own * 0.42, -0.10]]
}

// Hair palette per NPC slot (differentiates teammates visually)
const HAIR = ['#1A0A00', '#3e1a0c', '#8a6410', '#0e0520', '#2a1008']

// ── Wander (NPCs) ─────────────────────────────────────────────────
interface Wander { dx: number; dz: number; vx: number; vz: number; ph: number; spd: number }

export default function PitchTopDown({
  playerA, playerB, teamA, teamB, frameA, frameB, ballX, phase, kind,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rafRef    = useRef(0)
  const stateRef  = useRef({ ballX, frameA, frameB, phase, kind })
  const cacheRef  = useRef<Map<string, HTMLCanvasElement>>(new Map())
  const dogRef    = useRef({ fx: 0.10, vx: 0.00030, pause: 0 })
  const gkPhaseRef = useRef({ ph: '', t0: 0 })
  const animRef   = useRef<{ A: AnimState; B: AnimState }>({
    A: { prev: 'idle', target: 'idle', t0: 0 },
    B: { prev: 'idle', target: 'idle', t0: 0 },
  })
  const wanderRef = useRef<Wander[]>(
    // 8 NPC slots + 1 referee
    Array.from({ length: 9 }, () => ({
      dx: (Math.random() - 0.5) * 0.04,
      dz: (Math.random() - 0.5) * 0.04,
      vx: (Math.random() - 0.5) * 0.0004,
      vz: (Math.random() - 0.5) * 0.0004,
      ph: Math.random() * Math.PI * 2,
      spd: 0.7 + Math.random() * 0.7,
    }))
  )
  stateRef.current = { ballX, frameA, frameB, phase, kind }

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const c = canvas
    // DPR-aware sizing: the backing store gets extra physical pixels on
    // HiDPI/Retina screens so the pixel art stays crisp instead of being
    // upscaled (and blurred) by the browser. Drawing math stays in logical
    // CSS pixels via the setTransform(dpr,…) applied each frame in render().
    let dpr = 1
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      const cssW = Math.round(c.offsetWidth) || 900
      const cssH = Math.round(c.offsetHeight) || 460
      c.width = cssW * dpr
      c.height = cssH * dpr
    }
    resize()
    const ro = new ResizeObserver(resize); ro.observe(c)

    // Kick off the optional PNG sprite-sheet load. When it arrives, clear the
    // sprite cache so subsequent frames re-render using the real artwork.
    loadSpriteSheet(() => cacheRef.current.clear())
    loadDogSheet()
    loadGkSheet()

    // Build one frame from the PNG atlas: crop the cell, mirror if facing
    // left, and (when tint=true) multiply the team colour over it.
    function sheetSprite(colors: PlayerColors, frame: string, fl: boolean): HTMLCanvasElement {
      const { img, m } = _sheet!
      const idx = m.frames[frame] ?? m.frames.idle ?? 0
      const sx = (idx % m.cols) * m.frameW
      const sy = Math.floor(idx / m.cols) * m.frameH
      const cv = document.createElement('canvas')
      cv.width = m.frameW; cv.height = m.frameH
      const cx = cv.getContext('2d')!
      cx.imageSmoothingEnabled = false
      const blit = () => {
        cx.save()
        if (fl) { cx.translate(m.frameW, 0); cx.scale(-1, 1) }
        cx.drawImage(img, sx, sy, m.frameW, m.frameH, 0, 0, m.frameW, m.frameH)
        cx.restore()
      }
      blit()
      // Kit-only tint: recolour just the white/grey cloth pixels with the team
      // colour (preserving their shading), and leave skin, hair and boots alone.
      const tc = m.tint ? hexToRgb(colors.jersey) : null
      if (tc) {
        const id = cx.getImageData(0, 0, m.frameW, m.frameH)
        const d = id.data
        for (let p = 0; p < d.length; p += 4) {
          if (d[p + 3] < 8) continue
          const r = d[p], g = d[p + 1], b = d[p + 2]
          const mx = Math.max(r, g, b), mn = Math.min(r, g, b)
          // "kit" = bright and low-saturation (white/grey fabric)
          if (mx > 110 && mx - mn < 46) {
            const f = mx / 255
            d[p] = Math.round(tc[0] * f)
            d[p + 1] = Math.round(tc[1] * f)
            d[p + 2] = Math.round(tc[2] * f)
          }
        }
        cx.putImageData(id, 0, 0)
      }
      return cv
    }

    function sprite(colors: PlayerColors, frame: string, fl: boolean, hasBall: boolean): HTMLCanvasElement {
      const usingSheet = !!_sheet
      const key = `${usingSheet ? 'S' : 'P'}|${colors.jersey}|${colors.shorts}|${colors.hair ?? ''}|${frame}|${fl ? 1 : 0}|${hasBall ? 1 : 0}`
      if (!cacheRef.current.has(key)) {
        if (usingSheet) {
          cacheRef.current.set(key, sheetSprite(colors, frame, fl))
        } else {
          const sc = document.createElement('canvas')
          sc.width = CANVAS_W; sc.height = CANVAS_H
          // Procedural art only knows base poses — strip any tween/cycle suffix.
          const base = (frame.includes('fall') ? 'fall'
            : frame.includes('celebrate') ? 'celebrate'
            : frame.includes('shoot') ? 'shoot'
            : frame.startsWith('run') || frame.startsWith('dribble') ? 'run0'
            : 'idle') as FootballFrame
          drawFootballPlayer(sc.getContext('2d')!, base, colors, fl, hasBall)
          cacheRef.current.set(key, sc)
        }
      }
      return cacheRef.current.get(key)!
    }

    const colA: PlayerColors = { jersey: teamA.primaryColor, shorts: teamA.secondaryColor, socks: teamA.socksColor, boots: teamA.bootColor }
    const colB: PlayerColors = { jersey: teamB.primaryColor, shorts: teamB.secondaryColor, socks: teamB.socksColor, boots: teamB.bootColor }

    function npcColors(base: PlayerColors, slotIdx: number): PlayerColors {
      return { ...base, hair: HAIR[slotIdx % HAIR.length] }
    }

    function updateWander(w: Wander) {
      w.vx += (Math.random() - 0.5) * 0.00010
      w.vz += (Math.random() - 0.5) * 0.00010
      w.vx *= 0.994; w.vz *= 0.994
      const spd = Math.hypot(w.vx, w.vz)
      if (spd > 0.0009) { w.vx *= 0.0009 / spd; w.vz *= 0.0009 / spd }
      w.dx += w.vx; w.dz += w.vz
      if (Math.abs(w.dx) > 0.08) w.vx *= -1
      if (Math.abs(w.dz) > 0.06) w.vz *= -1
      w.ph += 0.045 * w.spd
    }

    function npcFrame(w: Wander, t: number): string {
      if (Math.hypot(w.vx, w.vz) < 0.0001) return 'idle'
      if (!_sheet) return Math.sin(w.ph) > 0 ? 'run0' : 'run1'
      // Smooth multi-frame trot, phase-offset per NPC so they're not in lockstep.
      return RUN_CYCLE[Math.floor(t * 0.0035 + w.ph * 2) % RUN_CYCLE.length]
    }

    function drawSprite(
      ctx: CanvasRenderingContext2D, W: number, H: number,
      colors: PlayerColors, frame: string, fl: boolean,
      px: number, pz: number,
      isAgent: boolean, hasBall: boolean, teamCol: string, t: number,
    ) {
      const { x, y, sc } = proj(px, pz, W, H)
      const sp = sprite(colors, frame, fl, hasBall)
      // Height drives the on-screen footprint; width follows the sprite's own
      // aspect ratio so both the procedural art (70×100) and any PNG atlas
      // frame (e.g. 128×192) render undistorted. manifest `scale` tunes size.
      const mScale = _sheet?.m.scale ?? 1
      const sh = Math.max(CANVAS_H * 0.52, CANVAS_H * sc * 0.82) * mScale
      const sw = sh * (sp.width / sp.height)

      // ── Procedural motion: gives the static frames life without new art ──
      // A per-player phase (from position) so nobody bobs in lockstep.
      // Motion only moves the sprite vertically (a hop / breathe); it never
      // changes its size, so the figure stays exactly the same scale every frame.
      const ph = px * 7.3 + pz * 5.1
      let bob = 0
      const isRunM = frame.startsWith('run') || frame.startsWith('dribble')
      if (isRunM) {
        bob = Math.abs(Math.sin(t * 0.0065 + ph)) * sh * 0.045   // gentle hop
      } else if (frame === 'idle') {
        bob = (Math.sin(t * 0.003 + ph) * 0.5 + 0.5) * sh * 0.010 // breathing
      } else if (frame.includes('celebrate')) {
        bob = Math.abs(Math.sin(t * 0.007 + ph)) * sh * 0.085     // excited jumps
      }
      const dw = sw, dh = sh

      // Ground shadow — shrinks a touch as the player hops (sells the height)
      const shadowK = 1 - (bob / sh) * 0.6
      ctx.fillStyle = `rgba(0,0,0,${0.30 * shadowK})`
      ctx.beginPath(); ctx.ellipse(x, y, sw * 0.36 * shadowK, sh * 0.055 * shadowK, 0, 0, Math.PI * 2); ctx.fill()

      // 🎮 Crispy pixel-art rendering — no smoothing = ISS chunky look
      ctx.imageSmoothingEnabled = false
      ctx.drawImage(sp, x - dw / 2, y - dh - bob, dw, dh)

      // Agent indicator (floating triangle)
      if (isAgent) {
        const ty = y - dh - bob - 10 * sc + Math.sin(t * 0.0052) * 4.5 * sc
        const ts = 9 * sc
        ctx.fillStyle = teamCol
        ctx.beginPath(); ctx.moveTo(x, ty + ts); ctx.lineTo(x - ts, ty); ctx.lineTo(x + ts, ty); ctx.closePath(); ctx.fill()
        ctx.strokeStyle = 'rgba(255,255,255,0.80)'; ctx.lineWidth = 1.2; ctx.stroke()
      }

    }

    const refColors: PlayerColors = { jersey: '#111111', shorts: '#111111', socks: '#111111', boots: '#FFD700', hair: '#1a0800' }

    function render(t: number) {
      const ctx = c.getContext('2d'); if (!ctx) return
      // Render in logical CSS pixels; the transform maps them onto the
      // higher-resolution backing store so everything draws sharp.
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const W = c.width / dpr, H = c.height / dpr
      const { ballX: bx, frameA: fA, frameB: fB, phase: ph, kind: kd } = stateRef.current

      // Track how long we've been in the current phase (for the keeper concede sequence).
      if (gkPhaseRef.current.ph !== ph) { gkPhaseRef.current.ph = ph; gkPhaseRef.current.t0 = t }
      const concedeMs = t - gkPhaseRef.current.t0

      drawStadium(ctx, W, H, t)
      drawOuterGrass(ctx, W, H)
      drawGrass(ctx, W, H)
      drawLines(ctx, W, H)

      // ── Caramel dog wandering the bottom-left grass apron ──────────
      const dg = dogRef.current
      if (dg.pause > 0) {
        dg.pause -= 1
      } else {
        dg.fx += dg.vx
        if (dg.fx < 0.04) { dg.fx = 0.04; dg.vx = Math.abs(dg.vx) }
        if (dg.fx > 0.17) { dg.fx = 0.17; dg.vx = -Math.abs(dg.vx) }
        if (Math.random() < 0.004) dg.pause = 40 + Math.random() * 90   // occasional sniff/stop
      }
      const dogFace = dg.vx > 0 ? 1 : -1
      const dogMoving = dg.pause <= 0
      // Step cadence is tied to DISTANCE travelled (not time) so the legs keep
      // pace with movement instead of sliding. ~14 steps per crossing.
      const dogStep = dg.fx * 150
      const dogBob = dogMoving ? Math.abs(Math.sin(dogStep)) * H * 0.005 : 0
      const dogY = H * 0.9 - dogBob
      if (_dog) {
        const wc = _dog.m.walkCycle ?? ['walk0', 'walk1']
        const key = !dogMoving ? (dg.pause > 70 ? 'sit' : 'stand')
                               : wc[Math.floor(dogStep) % wc.length]
        drawDogSheet(ctx, dg.fx * W, dogY, H * 0.104, dogFace, key)   // 20% smaller
      } else {
        drawCaramelDog(ctx, dg.fx * W, dogY, (W / 900) * 0.72, dogMoving ? t : 0, dogFace)
      }

      drawGoals(ctx, W, H, ph === 'goalB', ph === 'goalA')

      const slotsA = formation(true,  ph, bx)
      const slotsB = formation(false, ph, bx)

      // Update NPC + referee wander
      for (let i = 0; i < 9; i++) updateWander(wanderRef.current[i])

      type D = { pz: number; fn: () => void }
      const draws: D[] = []

      const agentAAtk = ph === 'attackA' || ph === 'goalA'
      const agentBAtk = ph === 'attackB' || ph === 'goalB'

      // Keepers barely roam; outfield NPCs wander freely.
      const gkScale = _sheet?.m.scale ?? 1
      slotsA.forEach((s, i) => {
        const isAg = i === 0, isGk = i === 1
        const w = isAg ? null : wanderRef.current[i - 1]
        const wk = isGk ? 0.25 : 1
        const px = s[0] + (w ? w.dx * wk : 0)
        const pz = s[1] + (w ? w.dz * wk : 0)
        if (isGk && _gk) {
          const key = gkKey(true, ph, kd, concedeMs, t)
          draws.push({ pz, fn: () => {
            const p = proj(px, pz, W, H)
            const idleH = Math.max(CANVAS_H * 0.52, CANVAS_H * p.sc * 0.82) * gkScale
            drawGkSheet(ctx, p.x, p.y, idleH, 1, key)
          } })
          return
        }
        const fr = isAg ? agentFrame(animRef.current.A, fA, t, !!_sheet) : (w ? npcFrame(w, t) : 'idle')
        const hasBall = isAg && agentAAtk
        const col = isAg ? { ...colA } : npcColors(colA, i)
        draws.push({ pz, fn: () => drawSprite(ctx, W, H, col, fr, false, px, pz, isAg && agentAAtk, hasBall, teamA.primaryColor, t) })
      })

      slotsB.forEach((s, i) => {
        const isAg = i === 0, isGk = i === 1
        const w = isAg ? null : wanderRef.current[4 + i - 1]
        const wk = isGk ? 0.25 : 1
        const px = s[0] + (w ? w.dx * wk : 0)
        const pz = s[1] + (w ? w.dz * wk : 0)
        if (isGk && _gk) {
          const key = gkKey(false, ph, kd, concedeMs, t)
          draws.push({ pz, fn: () => {
            const p = proj(px, pz, W, H)
            const idleH = Math.max(CANVAS_H * 0.52, CANVAS_H * p.sc * 0.82) * gkScale
            drawGkSheet(ctx, p.x, p.y, idleH, -1, key)
          } })
          return
        }
        const fr = isAg ? agentFrame(animRef.current.B, fB, t, !!_sheet) : (w ? npcFrame(w, t) : 'idle')
        const hasBall = isAg && agentBAtk
        const col = isAg ? { ...colB } : npcColors(colB, i)
        draws.push({ pz, fn: () => drawSprite(ctx, W, H, col, fr, true, px, pz, isAg && agentBAtk, hasBall, teamB.primaryColor, t) })
      })

      // ── Referee NPC (black kit, yellow boots, tracks play) ──────────
      const rw = wanderRef.current[8]
      const refPX = bx * 0.28 + rw.dx + Math.sin(t * 0.0009) * 0.06
      const refPZ = 0.22 + rw.dz + Math.sin(t * 0.0007) * 0.04
      const refFr = npcFrame(rw, t)
      draws.push({ pz: refPZ, fn: () => drawSprite(ctx, W, H, refColors, refFr, bx < 0, refPX, refPZ, false, false, '#FFD700', t) })

      const bz = Math.sin(t * 0.0013) * 0.08 + 0.12
      draws.push({ pz: bz, fn: () => drawBallAt(ctx, W, H, bx, bz, t, kd) })

      draws.sort((a, b) => a.pz - b.pz)
      draws.forEach(d => d.fn())

      // ── Shot / Goal visual effects ───────────────────────────────────
      if (kd === 'shot' || ph === 'goalA' || ph === 'goalB') {
        const goalSide = ph === 'goalA' ? -1 : ph === 'goalB' ? 1 : (bx > 0 ? 1 : -1)
        const { x: gx, y: gy } = proj(goalSide, 0, W, H)
        const pulse = 0.5 + 0.5 * Math.sin(t * 0.025)

        // Radial glow at target goal
        const glow = ctx.createRadialGradient(gx, gy, 0, gx, gy, W * 0.28)
        const isGoal = ph === 'goalA' || ph === 'goalB'
        glow.addColorStop(0, isGoal ? `rgba(255,215,0,${0.22 + pulse * 0.12})` : 'rgba(255,140,0,0.14)')
        glow.addColorStop(0.5, isGoal ? `rgba(255,180,0,${0.07 + pulse * 0.05})` : 'rgba(255,100,0,0.04)')
        glow.addColorStop(1, 'rgba(0,0,0,0)')
        ctx.fillStyle = glow
        ctx.fillRect(0, 0, W, H)

        // Ball trail when shooting
        if (kd === 'shot') {
          const { x: bsx, y: bsy } = proj(bx, bz, W, H)
          const trailLen = 5
          for (let i = trailLen; i >= 1; i--) {
            const tx = bsx + (gx - bsx) * (i / (trailLen * 4))
            const ty = bsy + (gy - bsy) * (i / (trailLen * 4))
            ctx.fillStyle = `rgba(255,255,255,${0.06 * (trailLen - i + 1)})`
            ctx.beginPath(); ctx.arc(tx, ty, 5 * (1 - i / (trailLen + 1)), 0, Math.PI * 2); ctx.fill()
          }
        }

        // Goal flash — screen edge pulse
        if (isGoal) {
          const edge = ctx.createRadialGradient(W/2, H/2, H * 0.3, W/2, H/2, W * 0.8)
          edge.addColorStop(0, 'rgba(0,0,0,0)')
          edge.addColorStop(1, `rgba(255,215,0,${0.18 * pulse})`)
          ctx.fillStyle = edge
          ctx.fillRect(0, 0, W, H)
        }
      }

      rafRef.current = requestAnimationFrame(render)
    }

    rafRef.current = requestAnimationFrame(render)
    return () => { cancelAnimationFrame(rafRef.current); ro.disconnect() }
  }, [playerA.id, playerB.id, teamA.code, teamB.code])

  return (
    <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
  )
}
