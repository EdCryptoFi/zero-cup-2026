'use client'

import { useEffect, useState } from 'react'
import { music } from '@/lib/music'
import { sound } from '@/lib/sound'

// Global sound on/off, present on every screen. Owns soundtrack startup
// (autoplay needs a gesture) and keeps SFX + music in sync via sound.toggleMute.
export default function MusicController() {
  const [muted, setMuted] = useState(false)

  useEffect(() => {
    setMuted(sound.isMuted())
    const onFirst = () => { music.start() }   // guarded internally vs the intro
    window.addEventListener('pointerdown', onFirst)
    window.addEventListener('keydown', onFirst)
    const onMute = (e: Event) => setMuted(!!(e as CustomEvent).detail)
    window.addEventListener('zc-mute', onMute)
    return () => {
      window.removeEventListener('pointerdown', onFirst)
      window.removeEventListener('keydown', onFirst)
      window.removeEventListener('zc-mute', onMute)
    }
  }, [])

  function toggle() {
    const m = sound.toggleMute()   // dispatches zc-mute → music follows + other buttons sync
    setMuted(m)
    if (!m) music.start()
  }

  return (
    <button
      onClick={toggle}
      aria-label={muted ? 'Unmute' : 'Mute'}
      title={muted ? 'Sound off' : 'Sound on'}
      className="fixed bottom-3 left-3 z-[90] pixel-text text-[13px] px-3 py-2 rounded"
      style={{ background: 'rgba(4,6,15,0.82)', border: '1px solid rgba(255,255,255,0.15)', color: '#cbd5e1', backdropFilter: 'blur(6px)' }}
    >
      {muted ? '🔇' : '🔊'}
    </button>
  )
}
