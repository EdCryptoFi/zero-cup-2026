'use client'

import { useEffect, useRef } from 'react'

interface Props {
  flagA: string
  flagB: string
  nameA: string
  nameB: string
  onComplete: () => void
}

export default function MatchIntroCinematic({ flagA, flagB, nameA, nameB, onComplete }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rafRef = useRef(0)
  const logoRef = useRef<HTMLImageElement | null>(null)
  const doneRef = useRef(false)

  useEffect(() => {
    const logo = new window.Image()
    logo.src = '/zerocup-logo.png'
    logoRef.current = logo

    const canvas = canvasRef.current
    if (!canvas) return
    const c = canvas

    const resize = () => { c.width = window.innerWidth; c.height = window.innerHeight }
    resize()
    window.addEventListener('resize', resize)

    const DURATION = 3.2 // seconds
    const startTime = performance.now()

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

      // ── Background ──────────────────────────────────────────────
      ctx.fillStyle = '#000511'
      ctx.fillRect(0, 0, W, H)

      // Subtle radial light
      const bg = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W * 0.6)
      bg.addColorStop(0, 'rgba(0,40,80,0.6)')
      bg.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, W, H)

      // ── Scanlines ───────────────────────────────────────────────
      ctx.fillStyle = 'rgba(0,0,0,0.18)'
      for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 2)

      // Zoom scale: slow from 1 to 1.4 (0-1.6s), then explosive 1.4→6 (1.6-2.8s)
      let zoom = 1
      if (t < 1.6) {
        zoom = 1 + (t / 1.6) * 0.4
      } else {
        const p = Math.min(1, (t - 1.6) / 1.2)
        zoom = 1.4 + p * p * 4.6  // ease-in quadratic: 1.4 → 6.0
      }

      // ── Logo (center) ──────────────────────────────────────────
      const img = logoRef.current
      const fadeIn = Math.min(1, t / 0.5)
      const fadeOut = t > 2.6 ? Math.max(0, 1 - (t - 2.6) / 0.5) : 1

      if (img && img.complete && img.naturalWidth > 0) {
        const baseW = Math.min(W * 0.36, H * 0.40, 280)
        const dw = baseW * zoom
        const dh = dw * (img.naturalHeight / img.naturalWidth)
        const dx = W / 2 - dw / 2
        const dy = H / 2 - dh / 2

        ctx.save()
        ctx.globalAlpha = fadeIn * fadeOut
        ctx.imageSmoothingEnabled = false
        ctx.drawImage(img, dx, dy, dw, dh)
        ctx.restore()
      }

      // ── Flags (left and right, slide in from sides) ────────────
      const flagSz = Math.min(W, H) * 0.16 * zoom
      const slideIn = Math.min(1, t / 0.7)
      const flagOffsetX = (1 - slideIn) * W * 0.35

      ctx.save()
      ctx.globalAlpha = Math.min(fadeIn, fadeOut) * slideIn
      ctx.font = `${flagSz}px serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'

      const leftX = W * 0.18 * zoom - flagOffsetX
      const rightX = W - W * 0.18 * zoom + flagOffsetX
      const midY = H / 2

      ctx.fillText(flagA, leftX, midY)
      ctx.fillText(flagB, rightX, midY)
      ctx.restore()

      // Team names below flags
      if (slideIn > 0.6 && zoom < 2.5) {
        const nameSz = Math.max(9, Math.min(W * 0.016, 18))
        ctx.save()
        ctx.globalAlpha = (slideIn - 0.6) / 0.4 * fadeOut * 0.8
        ctx.font = `${nameSz}px 'Press Start 2P', monospace`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillStyle = '#ffffff'
        ctx.shadowColor = '#ffffff'; ctx.shadowBlur = 8
        ctx.fillText(nameA.toUpperCase(), leftX, midY + flagSz * 0.65)
        ctx.fillText(nameB.toUpperCase(), rightX, midY + flagSz * 0.65)
        ctx.restore()
      }

      // VS divider line (appears at t=0.5, disappears with zoom)
      if (t > 0.5 && zoom < 2.0) {
        const vsA = Math.min(1, (t - 0.5) / 0.4) * Math.max(0, (2.0 - zoom) / 0.6)
        ctx.save()
        ctx.globalAlpha = vsA * 0.5
        ctx.strokeStyle = 'rgba(255,215,0,0.7)'
        ctx.lineWidth = 1
        ctx.setLineDash([6, 4])
        ctx.beginPath()
        ctx.moveTo(W / 2, H * 0.18)
        ctx.lineTo(W / 2, H * 0.82)
        ctx.stroke()
        ctx.setLineDash([])
        ctx.restore()

        // VS text
        const vsSz = Math.max(16, Math.min(W * 0.04, 42))
        ctx.save()
        ctx.globalAlpha = vsA
        ctx.font = `bold ${vsSz}px 'Press Start 2P', monospace`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillStyle = '#FFD700'
        ctx.shadowColor = '#FFD700'; ctx.shadowBlur = 18
        ctx.fillText('VS', W / 2, midY)
        ctx.restore()
      }

      // ── White flash at end ──────────────────────────────────────
      if (t > 2.5) {
        const flashA = Math.min(1, (t - 2.5) / 0.65)
        ctx.fillStyle = `rgba(255,255,255,${flashA})`
        ctx.fillRect(0, 0, W, H)
      }

      rafRef.current = requestAnimationFrame(render)
    }

    rafRef.current = requestAnimationFrame(render)

    return () => {
      cancelAnimationFrame(rafRef.current)
      window.removeEventListener('resize', resize)
    }
  }, [flagA, flagB, nameA, nameB, onComplete])

  return (
    <div className="fixed inset-0 z-50 cursor-pointer" onClick={() => {
      if (!doneRef.current) { doneRef.current = true; cancelAnimationFrame(rafRef.current); onComplete() }
    }}>
      <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
    </div>
  )
}
