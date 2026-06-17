'use client'

import { useEffect, useRef } from 'react'

interface Props { trigger: number; colors?: string[] }

// Bursts confetti each time `trigger` increments. Self-contained canvas overlay.
export default function Confetti({ trigger, colors = ['#FFD700', '#34d0ff', '#c46bff', '#34d399', '#ff5470'] }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const partsRef = useRef<any[]>([])
  const rafRef = useRef(0)

  useEffect(() => {
    const c = canvasRef.current; if (!c) return
    const ctx = c.getContext('2d'); if (!ctx) return
    const resize = () => { c.width = c.offsetWidth; c.height = c.offsetHeight }
    resize()
    const ro = new ResizeObserver(resize); ro.observe(c)

    const loop = () => {
      ctx.clearRect(0, 0, c.width, c.height)
      const parts = partsRef.current
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i]
        p.vy += 0.18; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life -= 1
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot)
        ctx.fillStyle = p.color; ctx.globalAlpha = Math.max(0, Math.min(1, p.life / 40))
        ctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 0.5); ctx.restore()
        if (p.life <= 0 || p.y > c.height + 20) parts.splice(i, 1)
      }
      if (parts.length > 0) rafRef.current = requestAnimationFrame(loop)
      else ctx.clearRect(0, 0, c.width, c.height)
    }
    rafRef.current = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(rafRef.current); ro.disconnect() }
  }, [])

  useEffect(() => {
    if (trigger <= 0) return
    const c = canvasRef.current; if (!c) return
    const W = c.width || c.offsetWidth
    // Clear previous burst so effects don't stack across goals
    partsRef.current = []
    for (let i = 0; i < 55; i++) {
      partsRef.current.push({
        x: W * (0.3 + Math.random() * 0.4), y: -10 - Math.random() * 40,
        vx: (Math.random() - 0.5) * 7, vy: Math.random() * 3 + 1,
        rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3,
        s: 6 + Math.random() * 7, color: colors[(Math.random() * colors.length) | 0],
        life: 70 + Math.random() * 40,
      })
    }
    cancelAnimationFrame(rafRef.current)
    const c2 = canvasRef.current; const ctx = c2?.getContext('2d')
    if (ctx && c2) {
      const loop = () => {
        ctx.clearRect(0, 0, c2.width, c2.height)
        const parts = partsRef.current
        for (let i = parts.length - 1; i >= 0; i--) {
          const p = parts[i]
          p.vy += 0.18; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life -= 1
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot)
          ctx.fillStyle = p.color; ctx.globalAlpha = Math.max(0, Math.min(1, p.life / 40))
          ctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 0.5); ctx.restore()
          if (p.life <= 0 || p.y > c2.height + 20) parts.splice(i, 1)
        }
        if (parts.length > 0) rafRef.current = requestAnimationFrame(loop)
        else ctx.clearRect(0, 0, c2.width, c2.height)
      }
      rafRef.current = requestAnimationFrame(loop)
    }
  }, [trigger, colors])

  return <canvas ref={canvasRef} className="absolute inset-0 pointer-events-none z-30" style={{ width: '100%', height: '100%' }} />
}
