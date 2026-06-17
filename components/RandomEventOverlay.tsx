'use client'

import { useEffect, useRef } from 'react'

export type RandomEvent = 'dog' | 'rain'

interface Props {
  type: RandomEvent
  flagA: string
  flagB: string
  coinsEarned: number
  onComplete: () => void
}

// ── Pixel dog draw ─────────────────────────────────────────────────
function drawCaramelDog(
  ctx: CanvasRenderingContext2D,
  cx: number, cy: number,
  scale: number, t: number,
  hasBall: boolean,
) {
  const s = scale
  const leg = Math.sin(t * 0.055) * s * 5

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.25)'
  ctx.beginPath()
  ctx.ellipse(cx, cy + 1, s * 22, s * 4, 0, 0, Math.PI * 2)
  ctx.fill()

  // Body
  ctx.fillStyle = '#C68642'
  ctx.fillRect(cx - s * 18, cy - s * 14, s * 28, s * 14)
  // Body highlight
  ctx.fillStyle = '#D4944A'
  ctx.fillRect(cx - s * 16, cy - s * 13, s * 24, s * 4)

  // Tail (wagging)
  const tailWag = Math.sin(t * 0.08) * 8
  ctx.fillStyle = '#A0522D'
  ctx.save()
  ctx.translate(cx - s * 18, cy - s * 10)
  ctx.rotate((-45 + tailWag) * Math.PI / 180)
  ctx.fillRect(0, -s * 10, s * 5, s * 12)
  ctx.restore()

  // Head
  ctx.fillStyle = '#C68642'
  ctx.fillRect(cx + s * 9, cy - s * 22, s * 16, s * 16)
  // Head top (slightly rounder via extra rect)
  ctx.fillRect(cx + s * 11, cy - s * 24, s * 12, s * 4)

  // Snout
  ctx.fillStyle = '#A0522D'
  ctx.fillRect(cx + s * 20, cy - s * 14, s * 8, s * 8)
  // Nose
  ctx.fillStyle = '#1a0a00'
  ctx.fillRect(cx + s * 24, cy - s * 14, s * 4, s * 3)

  // Eye
  ctx.fillStyle = '#1a0a00'
  ctx.fillRect(cx + s * 12, cy - s * 20, s * 3, s * 3)
  ctx.fillStyle = '#fff'
  ctx.fillRect(cx + s * 13, cy - s * 20, s * 1, s * 1)

  // Ears (floppy)
  ctx.fillStyle = '#8B4513'
  ctx.fillRect(cx + s * 10, cy - s * 26, s * 5, s * 8)
  ctx.fillRect(cx + s * 20, cy - s * 26, s * 5, s * 8)

  // Legs (alternating)
  ctx.fillStyle = '#A0522D'
  // Front legs
  ctx.fillRect(cx + s * 6, cy - s * 2 + leg, s * 5, s * 14 - leg)
  ctx.fillRect(cx + s * 14, cy - s * 2 - leg, s * 5, s * 14 + leg)
  // Back legs
  ctx.fillRect(cx - s * 15, cy - s * 2 - leg, s * 5, s * 14 + leg)
  ctx.fillRect(cx - s * 7, cy - s * 2 + leg, s * 5, s * 14 - leg)

  // Paws
  ctx.fillStyle = '#7a3c10'
  ctx.fillRect(cx + s * 5, cy + s * 10, s * 7, s * 3)
  ctx.fillRect(cx + s * 13, cy + s * 10, s * 7, s * 3)
  ctx.fillRect(cx - s * 16, cy + s * 10, s * 7, s * 3)
  ctx.fillRect(cx - s * 8, cy + s * 10, s * 7, s * 3)

  // Ball in mouth
  if (hasBall) {
    const bx = cx + s * 27, by = cy - s * 10
    const br = s * 7
    ctx.fillStyle = '#111'
    ctx.beginPath(); ctx.arc(bx, by, br + 1, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#e8e8e8'
    ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#222'
    ctx.beginPath(); ctx.arc(bx, by, br * 0.3, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,0.7)'
    ctx.beginPath(); ctx.arc(bx - br * 0.3, by - br * 0.3, br * 0.2, 0, Math.PI * 2); ctx.fill()
  }
}

export default function RandomEventOverlay({ type, flagA, flagB, coinsEarned, onComplete }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rafRef = useRef(0)
  const doneRef = useRef(false)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const c = canvas
    const resize = () => { c.width = window.innerWidth; c.height = window.innerHeight }
    resize()
    window.addEventListener('resize', resize)

    const startTime = performance.now()
    const DURATION = type === 'dog' ? 6.0 : 5.5

    // Rain particles
    const rain = Array.from({ length: 280 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      speed: 0.018 + Math.random() * 0.022,
      len: 0.025 + Math.random() * 0.035,
      alpha: 0.3 + Math.random() * 0.5,
    }))

    // Lightning flashes
    let nextLightning = 1.2
    let lightningActive = 0

    function render(now: number) {
      const t = (now - startTime) / 1000

      if (t >= DURATION && !doneRef.current) {
        doneRef.current = true
        cancelAnimationFrame(rafRef.current)
        onComplete()
        return
      }

      const ctx = c.getContext('2d')
      if (!ctx) { rafRef.current = requestAnimationFrame(render); return }
      const W = c.width, H = c.height

      if (type === 'rain') {
        // ── RAIN STORM ─────────────────────────────────────────────
        // Dark storm overlay
        ctx.fillStyle = '#010510'
        ctx.fillRect(0, 0, W, H)

        // Storm clouds gradient
        const cl = ctx.createLinearGradient(0, 0, 0, H * 0.5)
        cl.addColorStop(0, 'rgba(15,20,40,0.98)')
        cl.addColorStop(1, 'rgba(20,30,60,0.6)')
        ctx.fillStyle = cl
        ctx.fillRect(0, 0, W, H * 0.5)

        // Lightning
        if (t > nextLightning) {
          lightningActive = t + 0.18
          nextLightning = t + 0.8 + Math.random() * 1.4
        }
        if (t < lightningActive) {
          ctx.fillStyle = `rgba(200,220,255,${0.35 * Math.sin((t - (lightningActive - 0.18)) / 0.18 * Math.PI)})`
          ctx.fillRect(0, 0, W, H)
          // Lightning bolt
          const lx = W * (0.3 + Math.random() * 0.4)
          ctx.strokeStyle = 'rgba(220,230,255,0.9)'
          ctx.lineWidth = 3
          ctx.beginPath()
          ctx.moveTo(lx, 0)
          ctx.lineTo(lx - 20, H * 0.25)
          ctx.lineTo(lx + 10, H * 0.3)
          ctx.lineTo(lx - 25, H * 0.55)
          ctx.stroke()
          ctx.lineWidth = 1
          ctx.strokeStyle = 'rgba(255,255,255,0.5)'
          ctx.stroke()
        }

        // Rain drops
        ctx.lineWidth = 1.2
        for (const p of rain) {
          const x = ((p.x + t * 0.005) % 1) * W
          const y = ((p.y + t * p.speed) % 1) * H
          ctx.strokeStyle = `rgba(160,185,255,${p.alpha})`
          ctx.beginPath()
          ctx.moveTo(x, y)
          ctx.lineTo(x - 3, y + p.len * H)
          ctx.stroke()
        }

        // Pitch silhouette (darker bottom)
        ctx.fillStyle = 'rgba(0,8,0,0.55)'
        ctx.fillRect(0, H * 0.5, W, H * 0.5)

        // Puddle effects
        if (t > 1.5) {
          for (let i = 0; i < 5; i++) {
            const px = W * (0.1 + i * 0.2), py = H * 0.72
            const pr = 15 + Math.sin(t * 3 + i) * 5
            ctx.fillStyle = 'rgba(80,110,180,0.12)'
            ctx.beginPath(); ctx.ellipse(px, py, pr * 2, pr * 0.4, 0, 0, Math.PI * 2); ctx.fill()
          }
        }

        // Event title
        const titleA = Math.min(1, t / 0.5)
        ctx.save()
        ctx.globalAlpha = titleA
        ctx.textAlign = 'center'
        ctx.font = `bold ${Math.min(W * 0.055, 52)}px 'Press Start 2P', monospace`
        ctx.fillStyle = '#3ad8ff'
        ctx.shadowColor = '#3ad8ff'; ctx.shadowBlur = 25
        ctx.fillText('⛈ EXTREME RAIN!', W / 2, H * 0.22)
        ctx.shadowBlur = 0
        ctx.font = `${Math.min(W * 0.028, 26)}px 'Press Start 2P', monospace`
        ctx.fillStyle = '#ef4444'
        ctx.fillText('MATCH CANCELLED', W / 2, H * 0.32)
        ctx.restore()

      } else {
        // ── CACHORRO CARAMELO ──────────────────────────────────────
        // Green pitch
        ctx.fillStyle = '#1a4f0a'
        ctx.fillRect(0, 0, W, H)
        // Grass stripes
        for (let i = 0; i < 8; i++) {
          ctx.fillStyle = i % 2 === 0 ? '#217314' : '#1a5f0a'
          ctx.fillRect(i * W / 8, 0, W / 8, H)
        }
        // Pitch lines
        ctx.strokeStyle = 'rgba(255,255,255,0.6)'
        ctx.lineWidth = 2
        ctx.strokeRect(W * 0.05, H * 0.05, W * 0.9, H * 0.9)
        ctx.beginPath(); ctx.moveTo(W * 0.5, H * 0.05); ctx.lineTo(W * 0.5, H * 0.95); ctx.stroke()

        // Dog runs across from left to right
        const dogProgress = Math.min(1, t / 4.5)
        const dogX = -150 + dogProgress * (W + 300)
        const dogY = H * 0.52
        const dogScale = 1.8 + dogProgress * 0.4
        const hasBall = t > 1.0 && t < 4.0

        drawCaramelDog(ctx, dogX, dogY, dogScale, now, hasBall)

        // Dust/paw prints trail
        if (t > 0.5) {
          for (let i = 0; i < 6; i++) {
            const trailX = dogX - 60 - i * 55
            const trailY = dogY + 8 + (i % 2 === 0 ? -4 : 4)
            if (trailX > 0 && trailX < W) {
              ctx.fillStyle = `rgba(150,100,50,${0.3 - i * 0.04})`
              ctx.beginPath(); ctx.ellipse(trailX, trailY, 5, 3, 0, 0, Math.PI * 2); ctx.fill()
            }
          }
        }

        // Event title
        const titleA = Math.min(1, t / 0.5)
        ctx.save()
        ctx.globalAlpha = titleA
        ctx.textAlign = 'center'
        ctx.font = `bold ${Math.min(W * 0.048, 46)}px 'Press Start 2P', monospace`
        ctx.fillStyle = '#FFD700'
        ctx.shadowColor = '#FFD700'; ctx.shadowBlur = 20
        ctx.fillText('🐕 CARAMEL DOG INVASION!', W / 2, H * 0.18)
        ctx.shadowBlur = 0
        ctx.font = `${Math.min(W * 0.026, 24)}px 'Press Start 2P', monospace`
        ctx.fillStyle = '#ef4444'
        ctx.fillText('THE DOG STOLE THE BALL!', W / 2, H * 0.28)
        ctx.fillStyle = '#ff8c00'
        ctx.fillText('MATCH CANCELLED', W / 2, H * 0.35)
        ctx.restore()
      }

      // ── Flags + Coins panel (appears at t > 1.5) ───────────────────
      if (t > 1.5) {
        const panelA = Math.min(1, (t - 1.5) / 0.6)
        const panelW = Math.min(W * 0.55, 440)
        const panelH = 90
        const panelX = W / 2 - panelW / 2
        const panelY = H * 0.78

        ctx.save()
        ctx.globalAlpha = panelA
        ctx.fillStyle = 'rgba(2,6,24,0.92)'
        ctx.strokeStyle = '#ffd700'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.roundRect(panelX, panelY, panelW, panelH, 6)
        ctx.fill(); ctx.stroke()

        const fSz = Math.min(panelH * 0.45, 36)
        ctx.font = `${fSz}px serif`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(flagA, panelX + panelW * 0.2, panelY + panelH / 2)
        ctx.fillText(flagB, panelX + panelW * 0.8, panelY + panelH / 2)

        ctx.font = `bold ${Math.min(panelW * 0.065, 26)}px 'Press Start 2P', monospace`
        ctx.fillStyle = '#ffd700'
        ctx.shadowColor = '#ffd700'; ctx.shadowBlur = 10
        ctx.fillText(`+${coinsEarned} ZC COINS`, panelX + panelW / 2, panelY + panelH * 0.38)
        ctx.shadowBlur = 0
        ctx.font = `${Math.min(panelW * 0.038, 15)}px 'Press Start 2P', monospace`
        ctx.fillStyle = '#86efac'
        ctx.fillText('COINS EARNED ANYWAY!', panelX + panelW / 2, panelY + panelH * 0.72)
        ctx.restore()
      }

      // Tap to continue hint
      if (t > 3) {
        const blink = Math.floor(t * 1.5) % 2 === 0
        if (blink) {
          ctx.save()
          ctx.globalAlpha = 0.7
          ctx.textAlign = 'center'
          ctx.font = `${Math.min(W * 0.018, 16)}px 'Press Start 2P', monospace`
          ctx.fillStyle = '#fff'
          ctx.fillText('TAP TO CONTINUE', W / 2, H * 0.95)
          ctx.restore()
        }
      }

      rafRef.current = requestAnimationFrame(render)
    }

    rafRef.current = requestAnimationFrame(render)
    return () => { cancelAnimationFrame(rafRef.current); window.removeEventListener('resize', resize) }
  }, [type, flagA, flagB, coinsEarned, onComplete])

  return (
    <div
      className="fixed inset-0 z-50 cursor-pointer"
      onClick={() => {
        if (!doneRef.current && (performance.now() / 1000) > 2) {
          doneRef.current = true
          cancelAnimationFrame(rafRef.current)
          onComplete()
        }
      }}
    >
      <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
    </div>
  )
}
