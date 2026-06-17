'use client'

import { useEffect, useRef } from 'react'

interface Props { trigger: number; colors?: string[] }

const DEFAULT_COLORS = ['#FFD700', '#34d0ff', '#c46bff', '#34d399', '#ff5470']

export default function Confetti({ trigger, colors }: Props) {
  const canvasRef  = useRef<HTMLCanvasElement>(null)
  const partsRef   = useRef<any[]>([])
  const rafRef     = useRef(0)
  const loopActive = useRef(false)

  // Start/restart animation loop (idempotent)
  const startLoop = () => {
    if (loopActive.current) return
    loopActive.current = true
    const c = canvasRef.current; if (!c) return
    const ctx = c.getContext('2d'); if (!ctx) return
    const tick = () => {
      const parts = partsRef.current
      ctx.clearRect(0, 0, c.width, c.height)
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i]
        p.vy += 0.18; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life -= 1
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot)
        ctx.fillStyle = p.color
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life / 40))
        ctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 0.5)
        ctx.restore()
        if (p.life <= 0 || p.y > c.height + 20) parts.splice(i, 1)
      }
      if (parts.length > 0) {
        rafRef.current = requestAnimationFrame(tick)
      } else {
        ctx.clearRect(0, 0, c.width, c.height)
        loopActive.current = false
      }
    }
    rafRef.current = requestAnimationFrame(tick)
  }

  // Canvas resize
  useEffect(() => {
    const c = canvasRef.current; if (!c) return
    const resize = () => { c.width = c.offsetWidth; c.height = c.offsetHeight }
    resize()
    const ro = new ResizeObserver(resize); ro.observe(c)
    return () => { cancelAnimationFrame(rafRef.current); ro.disconnect(); loopActive.current = false }
  }, [])

  // Spawn burst — only when trigger increments, colors NOT a dep (avoid infinite loop)
  useEffect(() => {
    if (trigger <= 0) return
    const c = canvasRef.current; if (!c) return
    const W = c.width || c.offsetWidth
    const col = colors ?? DEFAULT_COLORS
    // Reset — one clean burst per goal, no stacking
    partsRef.current = []
    for (let i = 0; i < 55; i++) {
      partsRef.current.push({
        x: W * (0.25 + Math.random() * 0.5),
        y: -10 - Math.random() * 40,
        vx: (Math.random() - 0.5) * 7,
        vy: Math.random() * 3 + 1,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.3,
        s: 6 + Math.random() * 7,
        color: col[(Math.random() * col.length) | 0],
        life: 70 + Math.random() * 40,
      })
    }
    cancelAnimationFrame(rafRef.current)
    loopActive.current = false
    startLoop()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trigger])   // ← trigger only — colors is a new array every render, must NOT be a dep

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 pointer-events-none z-30"
      style={{ width: '100%', height: '100%' }}
    />
  )
}
