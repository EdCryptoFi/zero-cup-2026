'use client'
import { useEffect, useRef, useCallback } from 'react'
import { TEAMS } from '@/lib/players-data'
import { sound } from '@/lib/sound'

interface Props { onDismiss: () => void }

const SCROLL_FLAGS = [...TEAMS, ...TEAMS]

export default function IntroOverlay({ onDismiss }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rafRef = useRef(0)
  const audioStarted = useRef(false)
  const logoImgRef = useRef<HTMLImageElement | null>(null)

  const dismiss = useCallback(() => {
    sound.stopIntro()
    sound.ui()
    onDismiss()
  }, [onDismiss])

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

    tryStartAudio()

    // Preload logo image
    const logo = new window.Image()
    logo.src = '/zerocup-logo.png'
    logoImgRef.current = logo

    const resize = () => {
      c.width = window.innerWidth
      c.height = window.innerHeight
    }
    resize()
    window.addEventListener('resize', resize)

    // Stars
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

      // Background
      ctx.fillStyle = '#000d1f'
      ctx.fillRect(0, 0, W, H)

      // Stars
      for (const s of stars) {
        const twinkle = 0.3 + 0.7 * Math.abs(Math.sin(t * 1.3 + s.phase))
        ctx.fillStyle = `rgba(180,220,255,${(twinkle * 0.65).toFixed(2)})`
        ctx.beginPath()
        ctx.arc(s.x * W, s.y * H, s.r, 0, Math.PI * 2)
        ctx.fill()
      }

      // Scanlines
      ctx.fillStyle = 'rgba(0,0,0,0.13)'
      for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 2)

      // CRT vignette
      const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.28, W / 2, H / 2, H * 0.84)
      vg.addColorStop(0, 'rgba(0,0,0,0)')
      vg.addColorStop(1, 'rgba(0,0,0,0.58)')
      ctx.fillStyle = vg
      ctx.fillRect(0, 0, W, H)

      // Accent lines
      ctx.strokeStyle = 'rgba(0,200,255,0.22)'
      ctx.lineWidth = 1
      ctx.beginPath(); ctx.moveTo(0, H * 0.088); ctx.lineTo(W, H * 0.088); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(0, H * 0.875); ctx.lineTo(W, H * 0.875); ctx.stroke()

      // PNG Logo animation — entrance once, then continuous loop
      const logoAlpha = Math.min(1, t / 0.8)
      const img = logoImgRef.current

      if (img && img.complete && img.naturalWidth > 0) {
        // Entrance scale-in over 0.9s, then idle loop
        const scaleIn = Math.min(1, t / 0.9)
        // Continuous: gentle bob + scale pulse
        const bob = Math.sin(t * 1.8) * H * 0.018
        const scalePulse = 1 + Math.sin(t * 2.4) * 0.025
        const sc = (0.55 + 0.45 * scaleIn) * scalePulse

        // 2x bigger than before
        const maxW = Math.min(W * 0.78, H * 0.82, 560)
        const dw = maxW * sc
        const dh = dw * (img.naturalHeight / img.naturalWidth)
        const dx = W / 2 - dw / 2
        const baseY = H * 0.14
        const dy = baseY + bob

        // Pulsing glow behind logo
        const glowR = dw * 0.7
        const glowAlpha = 0.12 + Math.sin(t * 2.4) * 0.10
        const gl = ctx.createRadialGradient(W / 2, dy + dh / 2, 0, W / 2, dy + dh / 2, glowR)
        gl.addColorStop(0, `rgba(0,200,255,${glowAlpha})`)
        gl.addColorStop(0.5, `rgba(0,120,200,${glowAlpha * 0.4})`)
        gl.addColorStop(1, 'rgba(0,0,0,0)')
        ctx.fillStyle = gl
        ctx.fillRect(W / 2 - glowR, dy + dh / 2 - glowR, glowR * 2, glowR * 2)

        ctx.save()
        ctx.globalAlpha = logoAlpha
        ctx.imageSmoothingEnabled = false
        ctx.drawImage(img, dx, dy, dw, dh)
        ctx.restore()

        // Sub-tagline below logo
        if (logoAlpha > 0.2) {
          const subY = dy + dh + 16
          const subSz = Math.max(8, Math.min(W * 0.014, 15))
          const tagAlpha = logoAlpha * (0.45 + Math.sin(t * 1.6) * 0.15)
          ctx.globalAlpha = tagAlpha
          ctx.textAlign = 'center'
          ctx.font = `${subSz}px 'Press Start 2P', monospace`
          ctx.shadowColor = '#00f5ff'; ctx.shadowBlur = 6
          ctx.fillStyle = '#00f5ff'
          ctx.fillText('AI FOOTBALL CHAMPIONSHIP', W / 2, subY)
          ctx.fillStyle = 'rgba(0,245,255,0.55)'
          ctx.fillText('POWERED BY 0G DECENTRALIZED AI', W / 2, subY + subSz * 1.85)
          ctx.globalAlpha = 1
          ctx.shadowBlur = 0
        }
      } else {
        // Fallback while image loads
        ctx.save()
        ctx.globalAlpha = Math.min(1, t / 0.8) * 0.6
        ctx.textAlign = 'center'
        const sz = Math.min(W * 0.14, H * 0.16, 120)
        ctx.font = `bold ${sz}px 'Press Start 2P', monospace`
        ctx.fillStyle = '#00f5ff'
        ctx.shadowColor = '#00f5ff'; ctx.shadowBlur = 30
        ctx.fillText('ZERO CUP', W / 2, H * 0.42)
        ctx.restore()
      }

      // Scrolling flag strip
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

      // PRESS START (blinking)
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

      // Bottom disclaimer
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
