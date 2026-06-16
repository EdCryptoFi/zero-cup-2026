'use client'

import { useEffect, useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { TEAMS } from '@/lib/players-data'
import { sound } from '@/lib/sound'

// Retro "attract mode" intro — original homage to 16-bit football intros.
// No third-party logos or assets. Plays the original chiptune theme on the
// first user gesture (required by browser autoplay policy).
export default function IntroSplash({ onStart }: { onStart: () => void }) {
  const [starting, setStarting] = useState(false)
  const [muted, setMuted] = useState(false)
  useEffect(() => { setMuted(sound.isMuted()) }, [])

  const start = useCallback(() => {
    if (starting) return
    setStarting(true)
    sound.resume()
    if (!sound.isMuted()) sound.playIntro()
    setTimeout(onStart, 650)
  }, [starting, onStart])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') start() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [start])

  const flags = [...TEAMS, ...TEAMS].map(t => t.flag)

  return (
    <AnimatePresence>
      {!starting && (
        <motion.div
          exit={{ opacity: 0, scale: 1.06 }}
          transition={{ duration: 0.55 }}
          onClick={start}
          className="fixed inset-0 z-[100] overflow-hidden cursor-pointer select-none"
          style={{ background: 'radial-gradient(ellipse at 50% 30%, #0b1f3a 0%, #04060f 70%)' }}
        >
          {/* moving grid floor */}
          <div className="absolute inset-0 pointer-events-none" style={{
            backgroundImage: 'linear-gradient(rgba(0,245,255,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(0,245,255,0.05) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
            maskImage: 'linear-gradient(to bottom, transparent 40%, black 100%)',
            WebkitMaskImage: 'linear-gradient(to bottom, transparent 40%, black 100%)',
          }} />
          {/* scanlines */}
          <div className="absolute inset-0 pointer-events-none" style={{
            background: 'repeating-linear-gradient(to bottom, transparent 0, transparent 3px, rgba(0,0,0,0.22) 3px, rgba(0,0,0,0.22) 4px)',
          }} />

          <div className="relative h-full flex flex-col items-center justify-center px-4">
            <motion.div
              initial={{ opacity: 0, y: -30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, type: 'spring', stiffness: 120 }}
              className="pixel-text text-[10px] sm:text-sm tracking-[0.5em] text-arena-cyan/70 mb-5 text-center"
            >
              ZERO GRAVITY LABS PRESENTS
            </motion.div>

            {/* Title with shine sweep */}
            <motion.h1
              initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.25, type: 'spring', stiffness: 90 }}
              className="pixel-text text-5xl sm:text-7xl md:text-8xl text-center leading-none relative"
              style={{ color: '#FFD700', textShadow: '0 0 18px rgba(255,215,0,0.5), 4px 4px 0 #b45309, 0 0 60px rgba(255,215,0,0.25)' }}
            >
              ZERO CUP
              <motion.span
                className="absolute inset-0 pointer-events-none"
                initial={{ x: '-120%' }} animate={{ x: '120%' }}
                transition={{ delay: 1, duration: 1.1, repeat: Infinity, repeatDelay: 2.2, ease: 'easeInOut' }}
                style={{ background: 'linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.55) 50%, transparent 60%)', mixBlendMode: 'screen' }}
              >
                ZERO CUP
              </motion.span>
            </motion.h1>

            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}
              className="pixel-text text-[9px] sm:text-[12px] tracking-[0.35em] text-arena-cyan mt-4 mb-1"
            >
              ★ AI SUPER SOCCER ★
            </motion.div>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 }}
              className="pixel-text text-[7px] sm:text-[9px] tracking-[0.3em] text-white/35 mb-12"
            >
              WORLD CUP 2026 · POWERED BY 0G
            </motion.div>

            {/* Flag marquee */}
            <div className="w-full max-w-2xl overflow-hidden mb-12 opacity-80" style={{ maskImage: 'linear-gradient(90deg, transparent, black 12%, black 88%, transparent)', WebkitMaskImage: 'linear-gradient(90deg, transparent, black 12%, black 88%, transparent)' }}>
              <div className="ticker-track flex gap-4 text-3xl">
                {flags.map((f, i) => <span key={i}>{f}</span>)}
              </div>
            </div>

            {/* PRESS START */}
            <motion.div
              animate={{ opacity: [1, 1, 0, 0] }}
              transition={{ duration: 1.1, repeat: Infinity, times: [0, 0.5, 0.55, 1] }}
              className="pixel-text text-[14px] sm:text-xl text-white"
              style={{ textShadow: '0 0 14px rgba(255,255,255,0.5)' }}
            >
              PRESS START
            </motion.div>
            <div className="pixel-text text-[7px] text-white/30 mt-3">CLICK · TAP · ENTER</div>
          </div>

          {/* mute toggle */}
          <button
            onClick={(e) => { e.stopPropagation(); setMuted(sound.toggleMute()) }}
            className="absolute bottom-4 right-4 pixel-text text-[12px] px-3 py-2 rounded"
            style={{ background: 'rgba(0,0,0,0.4)', border: '1px solid rgba(255,255,255,0.15)', color: '#cbd5e1' }}
          >
            {muted ? '🔇' : '🔊'}
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
