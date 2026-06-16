'use client'

// Background soundtrack: plays track 1, then track 2, then loops back.
// Uses an <audio> element so it survives client-side route changes.
// Respects the global mute (shared with SFX via the 'zc-mute' event).

const TRACKS = ['/music/track1.mp3', '/music/track2.mp3']
let audio: HTMLAudioElement | null = null
let idx = 0
let started = false

function isMuted(): boolean {
  try { return localStorage.getItem('zc_muted') === '1' } catch { return false }
}

function ensure(): HTMLAudioElement | null {
  if (typeof window === 'undefined') return null
  if (audio) return audio
  const a = new Audio()
  a.preload = 'auto'
  a.volume = 0.45
  a.addEventListener('ended', () => {
    idx = (idx + 1) % TRACKS.length
    a.src = TRACKS[idx]
    a.play().catch(() => {})
  })
  audio = a
  return a
}

export const music = {
  start() {
    // Don't talk over the chiptune intro; the menu starts the soundtrack.
    if (typeof window !== 'undefined' && (window as any).__zcIntroPlaying) return
    if (isMuted()) return
    const a = ensure(); if (!a) return
    if (started && !a.paused) return
    if (!a.src) { idx = 0; a.src = TRACKS[0] }
    started = true
    a.play().catch(() => {})
  },
  stop() { if (audio) audio.pause(); started = false },
  setMuted(m: boolean) {
    const a = ensure(); if (!a) return
    if (m) a.pause()
    else if (started) a.play().catch(() => {})
  },
  isStarted() { return started },
}

// Keep the soundtrack in sync with the global mute toggle.
if (typeof window !== 'undefined') {
  window.addEventListener('zc-mute', (e: Event) => {
    music.setMuted(!!(e as CustomEvent).detail)
  })
}
