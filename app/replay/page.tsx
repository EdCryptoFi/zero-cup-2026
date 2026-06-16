'use client'

import { Suspense, useState, useEffect, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'

const RECENT_REPLAYS = [
  { home: 'BRA', away: 'ARG', hs: 3, as: 2, hash: '0g://a91f...e2c4', date: '2026-06-14', len: '94:12' },
  { home: 'FRA', away: 'GER', hs: 1, as: 0, hash: '0g://7b32...11aa', date: '2026-06-13', len: '90:48' },
  { home: 'ESP', away: 'NED', hs: 2, as: 2, hash: '0g://cd80...9f0e', date: '2026-06-12', len: '96:30' },
  { home: 'JPN', away: 'CRO', hs: 0, as: 1, hash: '0g://3e17...77b1', date: '2026-06-11', len: '91:05' },
]

const FLAG_CSS: Record<string, string> = {
  BRA: 'linear-gradient(90deg,#1f9e3e 0 33%,#ffdf00 33% 66%,#012169 66%)',
  FRA: 'linear-gradient(90deg,#0055a4 0 33%,#ffffff 33% 66%,#ef4135 66%)',
  GER: 'linear-gradient(#111111 0 33%,#dd0000 33% 66%,#ffce00 66%)',
  ARG: 'linear-gradient(90deg,#6cb4ee 0 33%,#ffffff 33% 66%,#6cb4ee 66%)',
  ESP: 'linear-gradient(#aa151b 0 25%,#f1bf00 25% 75%,#aa151b 75%)',
  NED: 'linear-gradient(#ae1c28 0 33%,#f4f4f4 33% 66%,#21468b 66%)',
  JPN: 'linear-gradient(90deg,#f4f4f4 0 40%,#bc002d 40% 60%,#f4f4f4 60%)',
  CRO: 'linear-gradient(#ff0000 0 50%,#f4f4f4 50%)',
}

function ReplayContent() {
  const router = useRouter()
  const params = useSearchParams()
  const [hash, setHash] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'ok' | 'error'>('idle')
  const [err, setErr] = useState('')
  const [replayPos, setReplayPos] = useState(38)

  const loadReplay = useCallback(async (h: string) => {
    if (!h) return
    setStatus('loading'); setErr('')
    try {
      const res = await fetch(`/api/replay?hash=${encodeURIComponent(h)}`)
      const data = await res.json()
      if (!res.ok || !data?.result) throw new Error(data?.error || 'Replay not found on 0G')
      sessionStorage.setItem('zc_shared_result', JSON.stringify(data.result))
      sessionStorage.setItem('zc_shared_me', 'A')
      setStatus('ok')
      setTimeout(() => router.push('/match?shared=1'), 700)
    } catch (e) {
      setStatus('error'); setErr(e instanceof Error ? e.message : 'Failed to load')
    }
  }, [router])

  useEffect(() => {
    const h = params.get('hash')
    if (h) { setHash(h); loadReplay(h) }
  }, [params, loadReplay])

  return (
    <div className="zc-page zc-crt">
      <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 9001, opacity: .5, backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='2' height='2'%3E%3Crect width='1' height='1' fill='%23ffffff' fill-opacity='0.05'/%3E%3Crect x='1' y='1' width='1' height='1' fill='%23ffffff' fill-opacity='0.05'/%3E%3C/svg%3E\")" }} />

      <header className="snes-header" style={{ position: 'sticky', top: 0, zIndex: 100, display: 'flex', alignItems: 'center', gap: 14, padding: '12px 18px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }} onClick={() => router.push('/')}>
          <div style={{ width: 30, height: 30, display: 'grid', placeItems: 'center', background: 'linear-gradient(#39ff95,#0fae5c)', border: '3px solid #04210f', boxShadow: 'inset 2px 2px 0 #b6ffd6, inset -2px -2px 0 #067a3e', fontSize: 16 }}>⚽</div>
          <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 13, color: '#2dff8a', textShadow: '2px 2px 0 #04210f', letterSpacing: 1 }}>ZERO CUP</span>
        </div>
        <button onClick={() => router.push('/')} className="snes-btn-sec" style={{ fontSize: 8, padding: '8px 10px' }}>◄ BACK</button>
        <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 10, color: '#ffd23d', textShadow: '2px 2px 0 #5a3a00', letterSpacing: 1 }}>REPLAY VIEWER</span>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: '#2dff8a', border: '3px solid #060a14', background: '#0a1124', boxShadow: 'inset 2px 2px 0 #1c2a4c', padding: '7px 9px' }}>
            <span style={{ width: 8, height: 8, background: '#2dff8a', boxShadow: '0 0 8px #2dff8a', display: 'inline-block' }} />0G
          </div>
        </div>
      </header>

      <main style={{ maxWidth: 1120, margin: '0 auto', padding: '22px 18px' }}>
        {/* Player card */}
        <div style={{ padding: 16, background: 'linear-gradient(#13233f,#0d1830)', border: '4px solid #060a14', boxShadow: 'inset 3px 3px 0 #2f4068, inset -3px -3px 0 #060a14, 0 6px 0 #04130a', marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
            <span style={{ fontSize: 15 }}>⛓</span>
            <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 9, color: '#2dff8a' }}>NOW PLAYING · 0G STORAGE</span>
            <span style={{ marginLeft: 'auto', fontFamily: "'VT323', monospace", fontSize: 16, color: '#6f7da0' }}>0g://????...????</span>
          </div>

          {/* Score display */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 20, marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ width: 40, height: 27, border: '3px solid #060a14', background: FLAG_CSS['BRA'], display: 'inline-block' }} />
              <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 14, color: '#fff' }}>BRA</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 16px', background: 'linear-gradient(#cfd9ec,#7c8aa8)', border: '3px solid #060a14', boxShadow: 'inset 1px 1px 0 #fff, inset -1px -1px 0 #4a5670' }}>
              <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 20, color: '#0a1124' }}>3</span>
              <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 12, color: '#4a5670' }}>-</span>
              <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 20, color: '#0a1124' }}>2</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 14, color: '#fff' }}>ARG</span>
              <span style={{ width: 40, height: 27, border: '3px solid #060a14', background: FLAG_CSS['ARG'], display: 'inline-block' }} />
            </div>
          </div>

          {/* Scrubber */}
          <div style={{ position: 'relative', height: 30, marginBottom: 6 }}>
            <div style={{ position: 'absolute', top: 11, left: 0, right: 0, height: 8, background: '#0a1124', border: '2px solid #060a14' }} />
            <div style={{ position: 'absolute', top: 11, left: 0, width: `${replayPos}%`, height: 8, background: 'repeating-linear-gradient(90deg, #39ff95 0 8px, #16c46e 8px 12px)' }} />
            <div style={{ position: 'absolute', top: 4, left: '22%', fontSize: 11 }}>⚽</div>
            <div style={{ position: 'absolute', top: 4, left: '41%', fontSize: 11 }}>⚽</div>
            <div style={{ position: 'absolute', top: 4, left: '67%', fontSize: 11 }}>⚽</div>
            <div style={{ position: 'absolute', top: 4, left: '79%', fontSize: 11 }}>⚽</div>
            <input type="range" min={0} max={100} value={replayPos} onChange={e => setReplayPos(+e.target.value)}
              style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: 30, margin: 0, WebkitAppearance: 'none', appearance: 'none', background: 'transparent', cursor: 'pointer', accentColor: '#2dff8a' }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: '#ffd23d' }}>
            <span>{replayPos}&apos;</span>
            <span style={{ color: '#6f7da0' }}>90:00</span>
          </div>

          {/* Controls */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 14 }}>
            <button className="snes-btn-sec" style={{ fontSize: 9, padding: '10px 12px' }}>◄◄</button>
            <button className="snes-btn" style={{ fontSize: 9, padding: '10px 18px' }}>► PLAY</button>
            <button className="snes-btn-sec" style={{ fontSize: 9, padding: '10px 12px' }}>►►</button>
          </div>
        </div>

        {/* Hash input */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
          <input value={hash} onChange={e => setHash(e.target.value.trim())} onKeyDown={e => e.key === 'Enter' && loadReplay(hash)}
            placeholder="paste 0g:// replay hash..."
            style={{ flex: 1, fontFamily: "'VT323', monospace", fontSize: 18, color: '#6f7da0', padding: 12, background: '#0a1124', border: '3px solid #060a14', boxShadow: 'inset 2px 2px 0 #1c2a4c', outline: 'none' }} />
          <button onClick={() => loadReplay(hash)} disabled={!hash || status === 'loading'} className="snes-btn" style={{ fontSize: 9, padding: '0 16px' }}>
            {status === 'loading' ? 'LOADING…' : 'LOAD'}
          </button>
        </div>
        {status === 'ok' && <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: '#2dff8a', marginBottom: 10 }}>✓ VERIFIED — OPENING MATCH…</div>}
        {status === 'error' && <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: '#ff3b5c', marginBottom: 10 }}>✕ {err}</div>}

        {/* Recent replays */}
        <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 9, color: '#cfe0ff', marginBottom: 10 }}>RECENT REPLAYS</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {RECENT_REPLAYS.map((rp, i) => (
            <div key={i} onClick={() => setHash(rp.hash)}
              style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 14, padding: 12, background: 'linear-gradient(#13233f,#0d1830)', border: '3px solid #060a14', boxShadow: 'inset 2px 2px 0 #1c2a4c' }}>
              <span style={{ fontSize: 14 }}>⛓</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 24, height: 16, border: '2px solid #060a14', background: FLAG_CSS[rp.home] ?? '#2f4068', display: 'inline-block' }} />
                <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 9, color: '#cfe0ff' }}>{rp.hs}-{rp.as}</span>
                <span style={{ width: 24, height: 16, border: '2px solid #060a14', background: FLAG_CSS[rp.away] ?? '#2f4068', display: 'inline-block' }} />
              </div>
              <div style={{ flex: 1 }}>
                <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: '#cfe0ff' }}>{rp.home} v {rp.away}</span>
                <span style={{ fontFamily: "'VT323', monospace", fontSize: 15, color: '#6f7da0', marginLeft: 10 }}>{rp.hash}</span>
              </div>
              <span style={{ fontSize: 15, color: '#7d8aa6' }}>{rp.date}</span>
              <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: '#2dff8a' }}>{rp.len} →</span>
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}

export default function ReplayPage() {
  return (
    <Suspense fallback={
      <div className="zc-page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
        <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 11, color: '#2dff8a' }}>LOADING…</div>
      </div>
    }>
      <ReplayContent />
    </Suspense>
  )
}
