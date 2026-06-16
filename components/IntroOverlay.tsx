'use client'
import { useEffect, useRef, useCallback } from 'react'
import { drawFootballPlayer, PlayerColors, CANVAS_W, CANVAS_H } from '@/lib/pixel-football'
import { TEAMS } from '@/lib/players-data'
import { sound } from '@/lib/sound'

interface Props { onDismiss: () => void }

// Double the array for a seamless scroll loop
const SCROLL_FLAGS = [...TEAMS, ...TEAMS]

export default function IntroOverlay({ onDismiss }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rafRef = useRef(0)
  const audioStarted = useRef(false)

  const dismiss = useCallback(() => {
    sound.stopIntro()
    sound.ui()
    onDismiss()
  }, [onDismiss])

  // Start audio (requires user gesture on some browsers)
  function tryStartAudio() {
    if (audioStarted.current) return
    audioStarted.current = true
    try {
      sound.resume()
      sound.playIntro()
    } catch {}
  }

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const c = canvas

    // Try to start audio immediately (may be blocked until gesture)
    tryStartAudio()

    const resize = () => {
      c.width = window.innerWidth
      c.height = window.innerHeight
    }
    resize()
    window.addEventListener('resize', resize)

    // Pre-render player sprites
    const spriteCache = new Map<string, HTMLCanvasElement>()
    function getSprite(colors: PlayerColors, frame: string, fl: boolean): HTMLCanvasElement {
      const key = `${colors.jersey}|${frame}|${fl}`
      if (!spriteCache.has(key)) {
        const sc = document.createElement('canvas')
        sc.width = CANVAS_W; sc.height = CANVAS_H
        const sctx = sc.getContext('2d')
        if (sctx) drawFootballPlayer(sctx, frame as never, colors, fl, false)
        spriteCache.set(key, sc)
      }
      return spriteCache.get(key)!
    }

    // Pick two visually contrasting teams
    const teamA = TEAMS.find(t => t.code === 'BRA') ?? TEAMS[0]   // yellow
    const teamB = TEAMS.find(t => t.code === 'FRA') ?? TEAMS[2]   // blue
    const colA: PlayerColors = { jersey: teamA.primaryColor, shorts: teamA.secondaryColor, socks: teamA.socksColor, boots: teamA.bootColor, hair: '#1A0A00' }
    const colB: PlayerColors = { jersey: teamB.primaryColor, shorts: teamB.secondaryColor, socks: teamB.socksColor, boots: teamB.bootColor, hair: '#3e1a0c' }

    // Stars — random but seeded by index so they don't re-generate
    const stars = Array.from({ length: 140 }, (_, i) => ({
      x: ((i * 2654435761) >>> 0) / 0xFFFFFFFF,
      y: ((i * 1234567891) >>> 0) / 0xFFFFFFFF * 0.68,
      r: 0.4 + (i % 4) * 0.45,
      phase: i * 0.71,
    }))

    const startTime = performance.now()

    function render(now: number) {
      const t = (now - startTime) / 1000
      const W = c.width, H = c.height
      const ctx = c.getContext('2d')
      if (!ctx) { rafRef.current = requestAnimationFrame(render); return }

      // ── Background ───────────────────────────────────────────────
      ctx.fillStyle = '#000d1f'
      ctx.fillRect(0, 0, W, H)

      // ── Stars ────────────────────────────────────────────────────
      for (const s of stars) {
        const twinkle = 0.3 + 0.7 * Math.abs(Math.sin(t * 1.3 + s.phase))
        ctx.fillStyle = `rgba(180,220,255,${(twinkle * 0.65).toFixed(2)})`
        ctx.beginPath()
        ctx.arc(s.x * W, s.y * H, s.r, 0, Math.PI * 2)
        ctx.fill()
      }

      // ── Scanlines ────────────────────────────────────────────────
      ctx.fillStyle = 'rgba(0,0,0,0.13)'
      for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 2)

      // ── CRT vignette ─────────────────────────────────────────────
      const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.28, W / 2, H / 2, H * 0.84)
      vg.addColorStop(0, 'rgba(0,0,0,0)')
      vg.addColorStop(1, 'rgba(0,0,0,0.58)')
      ctx.fillStyle = vg
      ctx.fillRect(0, 0, W, H)

      // ── Top / bottom accent lines ────────────────────────────────
      ctx.strokeStyle = 'rgba(0,200,255,0.22)'
      ctx.lineWidth = 1
      ctx.beginPath(); ctx.moveTo(0, H * 0.088); ctx.lineTo(W, H * 0.088); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(0, H * 0.875); ctx.lineTo(W, H * 0.875); ctx.stroke()

      // ── ZERO CUP 2026 title ──────────────────────────────────────
      const logoAlpha = Math.min(1, t / 1.1)
      ctx.save()
      ctx.globalAlpha = logoAlpha
      ctx.textAlign = 'center'

      const pulse = 1 + Math.sin(t * 2.6) * 0.004
      ctx.translate(W / 2, H * 0.29)
      ctx.scale(pulse, pulse)

      // "ZERO"
      const zSz = Math.min(W * 0.115, H * 0.13, 110)
      ctx.font = `bold ${zSz}px 'Press Start 2P', monospace`
      ctx.shadowColor = '#00f5ff'; ctx.shadowBlur = 30 + Math.sin(t * 2) * 10
      ctx.fillStyle = '#00f5ff'
      ctx.fillText('ZERO', 0, 0)

      // "CUP"
      const cSz = Math.min(W * 0.095, H * 0.11, 90)
      ctx.font = `bold ${cSz}px 'Press Start 2P', monospace`
      ctx.shadowColor = '#FFD700'; ctx.shadowBlur = 22 + Math.sin(t * 2 + 1.2) * 8
      ctx.fillStyle = '#FFD700'
      ctx.fillText('CUP', 0, cSz * 1.22)

      // "2026"
      const ySz = Math.min(W * 0.055, H * 0.06, 52)
      ctx.font = `bold ${ySz}px 'Press Start 2P', monospace`
      ctx.shadowColor = '#ffffff'; ctx.shadowBlur = 8
      ctx.fillStyle = 'rgba(255,255,255,0.8)'
      ctx.fillText('2026', 0, cSz * 1.22 + ySz * 1.45)

      ctx.restore()

      // ── Sub-tagline ──────────────────────────────────────────────
      if (logoAlpha > 0.2) {
        const subY = H * 0.29 + Math.min(W * 0.095, H * 0.11, 90) * 1.22
                    + Math.min(W * 0.055, H * 0.06, 52) * 1.45 + 26
        const subSz = Math.max(9, Math.min(W * 0.016, 18))
        ctx.globalAlpha = logoAlpha * 0.55
        ctx.textAlign = 'center'
        ctx.font = `${subSz}px 'Press Start 2P', monospace`
        ctx.shadowColor = '#00f5ff'; ctx.shadowBlur = 4
        ctx.fillStyle = '#00f5ff'
        ctx.fillText('AI FOOTBALL CHAMPIONSHIP', W / 2, subY)
        ctx.fillStyle = 'rgba(0,245,255,0.5)'
        ctx.fillText('POWERED BY 0G DECENTRALIZED AI', W / 2, subY + subSz * 1.85)
        ctx.globalAlpha = 1
        ctx.shadowBlur = 0
      }

      // ── Animated players (fade in after 0.7s) ───────────────────
      if (t > 0.7) {
        const pAlpha = Math.min(1, (t - 0.7) / 0.6)
        ctx.globalAlpha = pAlpha

        const fps = 7
        const fi = Math.floor(t * fps) % 2
        const runA = fi === 0 ? 'run0' : 'run1'
        const runB = fi === 0 ? 'run1' : 'run0'

        const pScale = Math.min(H * 0.0038, 2.4)
        const pW = CANVAS_W * pScale
        const pH = CANVAS_H * pScale
        const pyBase = H * 0.76

        // Player A — left side
        const axC = W * 0.21
        ctx.fillStyle = teamA.primaryColor + '20'
        ctx.beginPath()
        ctx.ellipse(axC, pyBase - pH * 0.15, pW * 0.9, pH * 0.18, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.imageSmoothingEnabled = true
        ctx.imageSmoothingQuality = 'high'
        ctx.drawImage(getSprite(colA, runA, false), axC - pW / 2, pyBase - pH, pW, pH)

        // Flag + country label above A
        const fSzA = Math.round(pH * 0.24)
        ctx.font = `${fSzA}px serif`
        ctx.textAlign = 'center'
        ctx.fillText(teamA.flag, axC, pyBase - pH - fSzA * 0.2)
        const lbSz = Math.max(8, Math.min(pW * 0.3, 13))
        ctx.font = `bold ${lbSz}px 'Press Start 2P', monospace`
        ctx.fillStyle = '#00f5ff'
        ctx.shadowColor = '#00f5ff'; ctx.shadowBlur = 6
        ctx.fillText(teamA.code, axC, pyBase - pH - fSzA * 0.2 - fSzA - 4)
        ctx.shadowBlur = 0

        // Player B — right side
        const bxC = W * 0.79
        ctx.fillStyle = teamB.primaryColor + '20'
        ctx.beginPath()
        ctx.ellipse(bxC, pyBase - pH * 0.15, pW * 0.9, pH * 0.18, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.drawImage(getSprite(colB, runB, true), bxC - pW / 2, pyBase - pH, pW, pH)

        // Flag + country label above B
        const fSzB = Math.round(pH * 0.24)
        ctx.font = `${fSzB}px serif`
        ctx.fillText(teamB.flag, bxC, pyBase - pH - fSzB * 0.2)
        ctx.font = `bold ${lbSz}px 'Press Start 2P', monospace`
        ctx.fillStyle = '#FFD700'
        ctx.shadowColor = '#FFD700'; ctx.shadowBlur = 6
        ctx.fillText(teamB.code, bxC, pyBase - pH - fSzB * 0.2 - fSzB - 4)
        ctx.shadowBlur = 0

        // VS in center
        const vsSz = Math.min(W * 0.042, H * 0.048, 44)
        ctx.font = `bold ${vsSz}px 'Press Start 2P', monospace`
        ctx.fillStyle = '#FFD700'
        ctx.shadowColor = '#FFD700'
        ctx.shadowBlur = 18 + Math.sin(t * 4) * 8
        ctx.textAlign = 'center'
        ctx.fillText('VS', W / 2, pyBase - pH * 0.45)
        ctx.shadowBlur = 0

        ctx.globalAlpha = 1
      }

      // ── Scrolling flag strip ─────────────────────────────────────
      const stripH = Math.min(H * 0.085, 68)
      const stripY = H * 0.875
      ctx.fillStyle = 'rgba(0,8,24,0.92)'
      ctx.fillRect(0, stripY, W, stripH)
      ctx.strokeStyle = 'rgba(0,200,255,0.28)'
      ctx.lineWidth = 1
      ctx.beginPath(); ctx.moveTo(0, stripY); ctx.lineTo(W, stripY); ctx.stroke()

      const fW = Math.min(W / 9, 85)
      const totalFW = TEAMS.length * fW
      const offset = (t * 52) % totalFW

      ctx.save()
      ctx.beginPath()
      ctx.rect(0, stripY + 1, W, stripH - 1)
      ctx.clip()

      for (let i = 0; i < SCROLL_FLAGS.length; i++) {
        const team = SCROLL_FLAGS[i]
        const fx = i * fW - offset
        if (fx < -fW - 2 || fx > W + 2) continue
        ctx.fillStyle = team.primaryColor + '90'
        ctx.fillRect(fx + 1, stripY + 2, fW - 2, stripH - 4)
        const emSz = Math.round(stripH * 0.52)
        ctx.font = `${emSz}px serif`
        ctx.textAlign = 'center'
        ctx.fillText(team.flag, fx + fW / 2, stripY + stripH * 0.68)
        const codeSz = Math.max(6, Math.round(stripH * 0.18))
        ctx.font = `bold ${codeSz}px 'Press Start 2P', monospace`
        ctx.fillStyle = 'rgba(255,255,255,0.7)'
        ctx.fillText(team.code, fx + fW / 2, stripY + stripH - 5)
      }
      ctx.restore()

      // ── PRESS START (blinking, after 1.5s) ───────────────────────
      if (t > 1.5) {
        const blink = Math.floor(t * 1.5) % 2 === 0
        if (blink) {
          const psSz = Math.max(11, Math.min(W * 0.024, H * 0.033, 30))
          ctx.font = `bold ${psSz}px 'Press Start 2P', monospace`
          ctx.textAlign = 'center'
          ctx.fillStyle = '#ffffff'
          ctx.shadowColor = '#ffffff'
          ctx.shadowBlur = 14
          ctx.fillText('PRESS START', W / 2, H * 0.838)
          ctx.shadowBlur = 0
        }
      }

      // ── Bottom disclaimer ────────────────────────────────────────
      ctx.font = `bold ${Math.max(7, Math.min(W * 0.01, 11))}px monospace`
      ctx.textAlign = 'center'
      ctx.fillStyle = 'rgba(0,200,255,0.18)'
      ctx.fillText('ZERO CUP 2026  ·  ORIGINAL AI FOOTBALL GAME  ·  NOT AFFILIATED WITH KONAMI', W / 2, H - 9)

      rafRef.current = requestAnimationFrame(render)
    }

    rafRef.current = requestAnimationFrame(render)

    const onKey = (e: KeyboardEvent) => {
      tryStartAudio()
      if (e.key === ' ' || e.key === 'Enter') dismiss()
    }
    window.addEventListener('keydown', onKey)

    return () => {
      cancelAnimationFrame(rafRef.current)
      window.removeEventListener('resize', resize)
      window.removeEventListener('keydown', onKey)
    }
  }, [dismiss])

  return (
    <div
      className="fixed inset-0 z-50 cursor-pointer select-none"
      onClick={() => { tryStartAudio(); dismiss() }}
      onPointerMove={tryStartAudio}
      style={{ outline: 'none' }}
    >
      <canvas
        ref={canvasRef}
        style={{ width: '100%', height: '100%', display: 'block' }}
      />
    </div>
  )
}
