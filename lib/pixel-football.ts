// ISS-style 16-bit pixel art football players
// Canvas: 56x104 (14×26 "pixels" at P=4 each)

export type FootballFrame = 'idle' | 'run0' | 'run1' | 'dribble0' | 'dribble1' | 'shoot' | 'celebrate' | 'fall'

export interface PlayerColors {
  jersey: string
  shorts: string
  socks: string
  boots: string
  hair?: string
}

export const CANVAS_W = 56
export const CANVAS_H = 104
const P = 4

// ── Color helpers ─────────────────────────────────────────────────
function hexRgb(hex: string): [number, number, number] | null {
  if (!hex.startsWith('#') || hex.length < 7) return null
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ]
}

function adj(hex: string, n: number): string {
  const rgb = hexRgb(hex)
  if (!rgb) return hex
  const [r, g, b] = rgb.map(c => Math.max(0, Math.min(255, c + n)))
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`
}

// ── Pixel fill ────────────────────────────────────────────────────
function f(
  ctx: CanvasRenderingContext2D,
  x: number, y: number,
  color: string,
  w = 1, h = 1,
) {
  ctx.fillStyle = color
  ctx.fillRect(x * P, y * P, w * P, h * P)
}

// ── Draw outline (1 pixel dark border around any filled rect) ─────
function fo(
  ctx: CanvasRenderingContext2D,
  x: number, y: number,
  w = 1, h = 1,
) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)'
  // top
  ctx.fillRect((x - 0.15) * P, (y - 0.15) * P, (w + 0.3) * P, 0.15 * P)
  // bottom
  ctx.fillRect((x - 0.15) * P, (y + h) * P, (w + 0.3) * P, 0.15 * P)
  // left
  ctx.fillRect((x - 0.15) * P, y * P, 0.15 * P, h * P)
  // right
  ctx.fillRect((x + w) * P, y * P, 0.15 * P, h * P)
}

// ── Shadow under player ──────────────────────────────────────────
function drawShadow(ctx: CanvasRenderingContext2D, y: number) {
  ctx.fillStyle = 'rgba(0,0,0,0.28)'
  ctx.beginPath()
  ctx.ellipse(CANVAS_W / 2, y * P + P * 0.5, P * 3.5, P * 0.6, 0, 0, Math.PI * 2)
  ctx.fill()
}

// ── Ball ─────────────────────────────────────────────────────────
function drawBall(ctx: CanvasRenderingContext2D, x: number, y: number) {
  const cx = (x + 0.5) * P
  const cy = (y + 0.5) * P
  const r = P * 1.3

  ctx.fillStyle = '#f0f0f0'
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill()

  // Pentagon patches for football look
  ctx.fillStyle = '#111'
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.35, 0, Math.PI * 2); ctx.fill()

  ctx.strokeStyle = '#333'; ctx.lineWidth = 0.8
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2
    ctx.beginPath()
    ctx.moveTo(cx + Math.cos(a) * r * 0.35, cy + Math.sin(a) * r * 0.35)
    ctx.lineTo(cx + Math.cos(a) * r * 0.9, cy + Math.sin(a) * r * 0.9)
    ctx.stroke()
  }

  // Highlight
  ctx.fillStyle = 'rgba(255,255,255,0.6)'
  ctx.beginPath(); ctx.arc(cx - r * 0.3, cy - r * 0.3, r * 0.25, 0, Math.PI * 2); ctx.fill()
}

// ── Main draw function ────────────────────────────────────────────
export function drawFootballPlayer(
  ctx: CanvasRenderingContext2D,
  frame: FootballFrame,
  colors: PlayerColors,
  facingLeft = false,
  hasBall = false,
) {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H)

  if (facingLeft) {
    ctx.save()
    ctx.scale(-1, 1)
    ctx.translate(-CANVAS_W, 0)
  }

  const sk = '#F5C27A'              // skin tone
  const skD = '#E0A860'             // skin shadow
  const hr = colors.hair ?? '#1A0A00'
  const hrH = adj(hr, 50)           // hair highlight

  const J = colors.jersey
  const JH = adj(J, 70)             // jersey highlight
  const JD = adj(J, -45)            // jersey shadow
  const S = colors.shorts
  const SH = adj(S, 40)
  const K = colors.socks
  const KH = adj(K, 50)
  const B = colors.boots
  const BH = adj(B, 60)

  // ── GROUND SHADOW ───────────────────────────────────────────────
  if (frame !== 'fall') drawShadow(ctx, 23)

  // ── HAIR ────────────────────────────────────────────────────────
  f(ctx, 4, 0, hr, 6, 1)           // hair top
  f(ctx, 3, 1, hr, 8, 2)           // hair body
  f(ctx, 3, 1, hrH, 3, 1)          // hair highlight (left side)

  // ── HEAD ────────────────────────────────────────────────────────
  f(ctx, 3, 3, sk, 8, 4)           // face
  f(ctx, 3, 3, skD, 8, 1)          // forehead slight shadow from hair
  // cheekbones highlight
  f(ctx, 3, 4, JH.replace(JH, sk), 1, 2)
  // eyebrows
  f(ctx, 4, 3, '#5C3010', 2, 1)
  f(ctx, 8, 3, '#5C3010', 2, 1)
  // eyes
  f(ctx, 4, 4, '#1a1a2e', 2, 1)
  f(ctx, 8, 4, '#1a1a2e', 2, 1)
  // eye whites
  f(ctx, 4, 4, '#e0e0e0', 1, 1)
  f(ctx, 8, 4, '#e0e0e0', 1, 1)
  // pupils
  f(ctx, 5, 4, '#111', 1, 1)
  f(ctx, 9, 4, '#111', 1, 1)
  // nose
  f(ctx, 6, 5, skD, 2, 1)
  // mouth
  f(ctx, 5, 6, '#7A3020', 4, 1)
  f(ctx, 6, 6, '#cc8866', 2, 1)    // lips

  // ── NECK ────────────────────────────────────────────────────────
  f(ctx, 5, 7, sk, 4, 1)
  f(ctx, 5, 7, skD, 1, 1)          // neck shadow

  // ── JERSEY ──────────────────────────────────────────────────────
  // Upper jersey (highlight)
  f(ctx, 3, 8, JH, 8, 2)
  // Mid stripe (team accent)
  f(ctx, 3, 10, J, 8, 1)
  f(ctx, 3, 10, '#ffffff', 8, 1)   // white stripe detail
  f(ctx, 3, 10, J, 8, 1)           // overwrite with jersey (faint stripe effect)
  // Main jersey body
  f(ctx, 3, 11, J, 8, 3)
  // Lower jersey shadow
  f(ctx, 3, 14, JD, 8, 1)
  // Collar
  f(ctx, 5, 8, '#ffffff', 4, 1)
  f(ctx, 5, 8, JD, 4, 1)

  // ── ARMS ────────────────────────────────────────────────────────
  if (frame === 'celebrate') {
    // Arms raised high
    f(ctx, 1, 4, J, 2, 5)
    f(ctx, 11, 4, J, 2, 5)
    f(ctx, 1, 7, sk, 2, 2)
    f(ctx, 11, 7, sk, 2, 2)
  } else if (frame === 'shoot') {
    // Left arm outstretched for balance, right tucked
    f(ctx, 0, 9, J, 2, 4)
    f(ctx, 0, 11, sk, 2, 2)
    f(ctx, 12, 10, J, 2, 3)
    f(ctx, 12, 12, sk, 2, 1)
  } else if (frame === 'run0') {
    // Arms swing opposite to legs
    f(ctx, 0, 10, J, 2, 3)
    f(ctx, 0, 12, sk, 2, 2)
    f(ctx, 12, 9, J, 2, 3)
    f(ctx, 12, 11, sk, 2, 2)
  } else if (frame === 'run1') {
    f(ctx, 0, 9, J, 2, 3)
    f(ctx, 0, 11, sk, 2, 2)
    f(ctx, 12, 10, J, 2, 3)
    f(ctx, 12, 12, sk, 2, 2)
  } else {
    // Normal arms
    f(ctx, 1, 9, J, 2, 4)
    f(ctx, 1, 12, sk, 2, 2)
    f(ctx, 11, 9, J, 2, 4)
    f(ctx, 11, 12, sk, 2, 2)
  }

  // ── SHORTS ──────────────────────────────────────────────────────
  f(ctx, 3, 15, SH, 8, 1)          // shorts highlight
  f(ctx, 3, 16, S, 8, 2)
  // shorts stripe (side stripe accent)
  f(ctx, 3, 15, JD, 1, 3)
  f(ctx, 10, 15, JD, 1, 3)

  // ── LEGS (frame-dependent) ──────────────────────────────────────
  switch (frame) {
    case 'idle':
      // Standing, slight spread
      // Left leg
      f(ctx, 3, 18, K, 2, 5)
      f(ctx, 3, 18, KH, 2, 1)      // sock fold
      // Right leg
      f(ctx, 9, 18, K, 2, 5)
      f(ctx, 9, 18, KH, 2, 1)
      // Boots
      f(ctx, 2, 23, B, 4, 2)
      f(ctx, 2, 23, BH, 4, 1)      // boot highlight
      f(ctx, 4, 23, '#fff', 1, 1)  // lace
      f(ctx, 8, 23, B, 4, 2)
      f(ctx, 8, 23, BH, 4, 1)
      f(ctx, 10, 23, '#fff', 1, 1)
      if (hasBall) drawBall(ctx, 7, 22)
      break

    case 'run0':
      // Right leg forward, left leg back
      // Left leg (back)
      f(ctx, 2, 18, K, 2, 3)
      f(ctx, 1, 21, K, 2, 2)
      f(ctx, 0, 23, B, 4, 2)
      f(ctx, 0, 23, BH, 4, 1)
      // Right leg (forward)
      f(ctx, 9, 18, K, 2, 5)
      f(ctx, 9, 18, KH, 2, 1)
      f(ctx, 8, 23, B, 5, 2)
      f(ctx, 8, 23, BH, 5, 1)
      f(ctx, 10, 23, '#fff', 1, 1)
      if (hasBall) drawBall(ctx, 8, 22)
      break

    case 'run1':
      // Left leg forward, right leg back
      f(ctx, 3, 18, K, 2, 5)
      f(ctx, 3, 18, KH, 2, 1)
      f(ctx, 2, 23, B, 5, 2)
      f(ctx, 2, 23, BH, 5, 1)
      f(ctx, 4, 23, '#fff', 1, 1)
      // Right (back)
      f(ctx, 10, 18, K, 2, 3)
      f(ctx, 11, 21, K, 2, 2)
      f(ctx, 10, 23, B, 4, 2)
      f(ctx, 10, 23, BH, 4, 1)
      if (hasBall) drawBall(ctx, 3, 22)
      break

    case 'dribble0':
      // Stepover — legs wide open
      f(ctx, 1, 18, K, 2, 4)
      f(ctx, 1, 18, KH, 2, 1)
      f(ctx, 10, 18, K, 2, 4)
      f(ctx, 10, 18, KH, 2, 1)
      f(ctx, 0, 22, B, 4, 2)
      f(ctx, 0, 22, BH, 4, 1)
      f(ctx, 9, 22, B, 4, 2)
      f(ctx, 9, 22, BH, 4, 1)
      if (hasBall) drawBall(ctx, 5, 23)
      break

    case 'dribble1':
      // Opposite stepover
      f(ctx, 3, 18, K, 2, 4)
      f(ctx, 3, 18, KH, 2, 1)
      f(ctx, 8, 18, K, 2, 4)
      f(ctx, 8, 18, KH, 2, 1)
      f(ctx, 2, 22, B, 4, 2)
      f(ctx, 2, 22, BH, 4, 1)
      f(ctx, 7, 22, B, 4, 2)
      f(ctx, 7, 22, BH, 4, 1)
      if (hasBall) drawBall(ctx, 6, 23)
      break

    case 'shoot': {
      // Planted left leg, right leg full extension kick
      f(ctx, 3, 18, K, 2, 5)
      f(ctx, 3, 18, KH, 2, 1)
      f(ctx, 2, 23, B, 4, 2)
      f(ctx, 2, 23, BH, 4, 1)
      // Right leg swinging forward+up
      f(ctx, 8, 17, K, 2, 2)       // upper thigh
      f(ctx, 9, 15, K, 2, 2)       // mid thigh
      f(ctx, 10, 13, K, 2, 2)      // lower extending
      f(ctx, 11, 11, K, 2, 2)      // calf
      f(ctx, 12, 9, B, 3, 2)       // boot at apex
      f(ctx, 12, 9, BH, 3, 1)
      break
    }

    case 'celebrate':
      // Wide stance, slight knee bend
      f(ctx, 2, 18, K, 2, 4)
      f(ctx, 2, 18, KH, 2, 1)
      f(ctx, 10, 18, K, 2, 4)
      f(ctx, 10, 18, KH, 2, 1)
      f(ctx, 1, 22, B, 4, 2)
      f(ctx, 1, 22, BH, 4, 1)
      f(ctx, 9, 22, B, 4, 2)
      f(ctx, 9, 22, BH, 4, 1)
      break

    case 'fall': {
      // Completely clear and redraw horizontal
      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H)

      // Ground shadow for fallen player
      ctx.fillStyle = 'rgba(0,0,0,0.2)'
      ctx.beginPath()
      ctx.ellipse(CANVAS_W / 2, 18 * P, P * 6, P * 0.8, 0, 0, Math.PI * 2)
      ctx.fill()

      // Horizontal body
      // Hair
      f(ctx, 0, 10, hr, 3, 4)
      f(ctx, 0, 10, hrH, 1, 2)
      // Face
      f(ctx, 1, 11, sk, 2, 2)
      f(ctx, 2, 11, '#1a1a2e', 1, 1) // eye
      // Body
      f(ctx, 3, 10, JH, 5, 1)
      f(ctx, 3, 11, J, 5, 2)
      f(ctx, 3, 13, JD, 5, 1)
      // Arms
      f(ctx, 2, 9, sk, 1, 1)
      f(ctx, 2, 14, sk, 1, 1)
      // Shorts
      f(ctx, 8, 10, SH, 3, 1)
      f(ctx, 8, 11, S, 3, 2)
      // Socks
      f(ctx, 11, 10, KH, 2, 1)
      f(ctx, 11, 11, K, 2, 2)
      // Boot
      f(ctx, 13, 10, BH, 1, 1)
      f(ctx, 13, 11, B, 1, 2)
      break
    }
  }

  if (facingLeft) ctx.restore()
}

// ── Portrait (64×64, PP=4, 16×16 grid) ──────────────────────────
export const PORTRAIT_W = 64
export const PORTRAIT_H = 64
const PP = 4

export function drawPortrait(ctx: CanvasRenderingContext2D, colors: PlayerColors): void {
  ctx.clearRect(0, 0, PORTRAIT_W, PORTRAIT_H)

  const fp = (x: number, y: number, color: string, w = 1, h = 1) => {
    ctx.fillStyle = color; ctx.fillRect(x * PP, y * PP, w * PP, h * PP)
  }

  const sk = '#F5C27A'; const skD = '#D4904A'
  const hr = colors.hair ?? '#1A0A00'
  const hrH = adj(hr, 55)
  const J = colors.jersey; const JH = adj(J, 70); const JD = adj(J, -40)

  // Background (dark team tint)
  const rgb = hexRgb(J)
  ctx.fillStyle = rgb ? `rgb(${Math.round(rgb[0]*0.2)},${Math.round(rgb[1]*0.2)},${Math.round(rgb[2]*0.2)})` : '#0a0a14'
  ctx.fillRect(0, 0, PORTRAIT_W, PORTRAIT_H)

  // Hair
  fp(3, 0, hr, 10, 1)
  fp(2, 1, hr, 12, 2)
  fp(2, 1, hrH, 4, 1)       // shine

  // Head
  fp(2, 3, sk, 12, 9)
  fp(2, 3, skD, 12, 1)       // forehead shadow from hair
  fp(2, 4, skD, 1, 7)        // left cheek shadow
  fp(13, 4, skD, 1, 7)       // right cheek shadow

  // Eyebrows
  fp(4, 4, '#5C3010', 3, 1)
  fp(9, 4, '#5C3010', 3, 1)

  // Eyes
  fp(4, 5, '#1a1a2e', 2, 2); fp(4, 5, '#d8d8d8', 1, 1); fp(5, 5, '#111', 1, 1)
  fp(10, 5, '#1a1a2e', 2, 2); fp(10, 5, '#d8d8d8', 1, 1); fp(11, 5, '#111', 1, 1)

  // Nose
  fp(7, 7, skD, 2, 1)
  fp(6, 8, skD, 1, 1); fp(9, 8, skD, 1, 1)

  // Mouth
  fp(5, 10, '#7A3020', 6, 1); fp(6, 10, '#cc8866', 4, 1)

  // Neck
  fp(6, 12, sk, 4, 1)

  // Jersey
  fp(0, 13, JH, 16, 1)
  fp(0, 14, J, 16, 1)
  fp(0, 15, JD, 16, 1)
  fp(5, 13, '#fff', 6, 1); fp(5, 13, J, 6, 1)  // collar
}

export function buildPlayerTexture(
  colors: PlayerColors,
  frame: FootballFrame,
  facingLeft = false,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = CANVAS_W
  canvas.height = CANVAS_H
  const ctx = canvas.getContext('2d')!
  drawFootballPlayer(ctx, frame, colors, facingLeft)
  return canvas
}
