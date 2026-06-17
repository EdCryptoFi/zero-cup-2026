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
  kind?: string
}

// ── Perspective: moderate foreshortening, closer to ISS style ───────
const HY  = 0.05   // far edge Y (fraction of canvas height)
const BY  = 0.95   // near edge Y
const FHW = 0.36   // far half-width — wider far end = less extreme perspective
const NHW = 0.53   // near half-width

function proj(px: number, pz: number, W: number, H: number) {
  const t  = (pz + 1) * 0.5
  const sy = (HY + t * (BY - HY)) * H
  const hw = (FHW + t * (NHW - FHW)) * W
  const sx = W * 0.5 + px * hw
  const sc = 0.62 + t * 0.54   // scale: 0.62 far → 1.16 near (gentler zoom)
  return { x: sx, y: sy, sc }
}

// ── Grass ──────────────────────────────────────────────────────────
function drawGrass(ctx: CanvasRenderingContext2D, W: number, H: number) {
  // Deep dark background (outside pitch)
  ctx.fillStyle = '#021006'
  ctx.fillRect(0, 0, W, H)

  const hy = HY * H, by = BY * H
  const lf = W * (0.5 - FHW), rf = W * (0.5 + FHW)
  const ln = W * (0.5 - NHW), rn = W * (0.5 + NHW)

  // Alternating stripes — vivid ISS-style green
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

  // Sharp stripe borders for crisp ISS look
  ctx.strokeStyle = 'rgba(0,0,0,0.12)'
  ctx.lineWidth = 1
  for (let s = 0; s <= N; s++) {
    const x0 = s / N
    const fx = lf + x0 * (rf - lf)
    const nx = ln + x0 * (rn - ln)
    ctx.beginPath(); ctx.moveTo(fx, hy); ctx.lineTo(nx, by); ctx.stroke()
  }

  // Depth gradient (darker at far end, lighter at near)
  const vg = ctx.createLinearGradient(0, hy, 0, by)
  vg.addColorStop(0,    'rgba(0,0,0,0.38)')
  vg.addColorStop(0.25, 'rgba(0,0,0,0.10)')
  vg.addColorStop(0.7,  'rgba(0,0,0,0)')
  vg.addColorStop(1,    'rgba(0,20,0,0.06)')
  ctx.fillStyle = vg
  ctx.beginPath()
  ctx.moveTo(lf, hy); ctx.lineTo(rf, hy); ctx.lineTo(rn, by); ctx.lineTo(ln, by)
  ctx.closePath(); ctx.fill()

  // Side vignette (darker edges)
  const eg = ctx.createLinearGradient(0, 0, W, 0)
  eg.addColorStop(0,    'rgba(0,0,0,0.50)')
  eg.addColorStop(0.08, 'rgba(0,0,0,0)')
  eg.addColorStop(0.92, 'rgba(0,0,0,0)')
  eg.addColorStop(1,    'rgba(0,0,0,0.50)')
  ctx.fillStyle = eg
  ctx.fillRect(0, 0, W, H)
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
  const gk: Slot = [own * 0.94, 0]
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
  const wanderRef = useRef<Wander[]>(
    Array.from({ length: 8 }, () => ({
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
    const resize = () => { c.width = Math.round(c.offsetWidth) || 900; c.height = Math.round(c.offsetHeight) || 460 }
    resize()
    const ro = new ResizeObserver(resize); ro.observe(c)

    function sprite(colors: PlayerColors, frame: FootballFrame, fl: boolean, hasBall: boolean): HTMLCanvasElement {
      const key = `${colors.jersey}|${colors.shorts}|${colors.hair ?? ''}|${frame}|${fl ? 1 : 0}|${hasBall ? 1 : 0}`
      if (!cacheRef.current.has(key)) {
        const sc = document.createElement('canvas')
        sc.width = CANVAS_W; sc.height = CANVAS_H
        drawFootballPlayer(sc.getContext('2d')!, frame, colors, fl, hasBall)
        cacheRef.current.set(key, sc)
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

    function npcFrame(w: Wander): FootballFrame {
      if (Math.hypot(w.vx, w.vz) < 0.0001) return 'idle'
      return Math.sin(w.ph) > 0 ? 'run0' : 'run1'
    }

    function drawSprite(
      ctx: CanvasRenderingContext2D, W: number, H: number,
      colors: PlayerColors, frame: FootballFrame, fl: boolean,
      px: number, pz: number,
      isAgent: boolean, hasBall: boolean, teamCol: string, t: number,
    ) {
      const { x, y, sc } = proj(px, pz, W, H)
      const sp = sprite(colors, frame, fl, hasBall)
      // Sprite scaled to ~65% of native canvas size — sprites are P=6 (84×156px native)
      // so 0.65 gives ~55×101px at sc=1, chunky ISS-style pixels
      const sw = CANVAS_W * sc * 0.65
      const sh = CANVAS_H * sc * 0.65

      // Ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.30)'
      ctx.beginPath(); ctx.ellipse(x, y, sw * 0.36, sh * 0.055, 0, 0, Math.PI * 2); ctx.fill()

      // 🎮 Crispy pixel-art rendering — no smoothing = ISS chunky look
      ctx.imageSmoothingEnabled = false
      ctx.drawImage(sp, x - sw / 2, y - sh, sw, sh)

      // Agent indicator (floating triangle)
      if (isAgent) {
        const ty = y - sh - 10 * sc + Math.sin(t * 0.0052) * 4.5 * sc
        const ts = 9 * sc
        ctx.fillStyle = teamCol
        ctx.beginPath(); ctx.moveTo(x, ty + ts); ctx.lineTo(x - ts, ty); ctx.lineTo(x + ts, ty); ctx.closePath(); ctx.fill()
        ctx.strokeStyle = 'rgba(255,255,255,0.80)'; ctx.lineWidth = 1.2; ctx.stroke()
      }

    }

    function render(t: number) {
      const ctx = c.getContext('2d'); if (!ctx) return
      const W = c.width, H = c.height
      const { ballX: bx, frameA: fA, frameB: fB, phase: ph, kind: kd } = stateRef.current

      drawGrass(ctx, W, H)
      drawLines(ctx, W, H)
      drawGoals(ctx, W, H, ph === 'goalB', ph === 'goalA')

      const slotsA = formation(true,  ph, bx)
      const slotsB = formation(false, ph, bx)

      // Update NPC wander
      for (let i = 0; i < 8; i++) updateWander(wanderRef.current[i])

      type D = { pz: number; fn: () => void }
      const draws: D[] = []

      const agentAAtk = ph === 'attackA' || ph === 'goalA'
      const agentBAtk = ph === 'attackB' || ph === 'goalB'

      slotsA.forEach((s, i) => {
        const isAg = i === 0
        const w = isAg ? null : wanderRef.current[i - 1]
        const px = s[0] + (w ? w.dx : 0)
        const pz = s[1] + (w ? w.dz : 0)
        const fr = isAg ? fA : (w ? npcFrame(w) : 'idle')
        const hasBall = isAg && agentAAtk
        const col = isAg ? { ...colA } : npcColors(colA, i)
        draws.push({ pz, fn: () => drawSprite(ctx, W, H, col, fr, false, px, pz, isAg && agentAAtk, hasBall, teamA.primaryColor, t) })
      })

      slotsB.forEach((s, i) => {
        const isAg = i === 0
        const w = isAg ? null : wanderRef.current[4 + i - 1]
        const px = s[0] + (w ? w.dx : 0)
        const pz = s[1] + (w ? w.dz : 0)
        const fr = isAg ? fB : (w ? npcFrame(w) : 'idle')
        const hasBall = isAg && agentBAtk
        const col = isAg ? { ...colB } : npcColors(colB, i)
        draws.push({ pz, fn: () => drawSprite(ctx, W, H, col, fr, true, px, pz, isAg && agentBAtk, hasBall, teamB.primaryColor, t) })
      })

      const bz = Math.sin(t * 0.0013) * 0.08 + 0.12
      draws.push({ pz: bz, fn: () => drawBallAt(ctx, W, H, bx, bz, t, kd) })

      draws.sort((a, b) => a.pz - b.pz)
      draws.forEach(d => d.fn())

      rafRef.current = requestAnimationFrame(render)
    }

    rafRef.current = requestAnimationFrame(render)
    return () => { cancelAnimationFrame(rafRef.current); ro.disconnect() }
  }, [playerA.id, playerB.id, teamA.code, teamB.code])

  return (
    <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
  )
}
