'use client'

import { Suspense, useState, useEffect, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { motion } from 'framer-motion'

function ReplayContent() {
  const router = useRouter()
  const params = useSearchParams()
  const [hash, setHash] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'ok' | 'error'>('idle')
  const [err, setErr] = useState('')

  const load = useCallback(async (h: string) => {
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
    if (h) { setHash(h); load(h) }
  }, [params, load])

  return (
    <main className="min-h-screen relative scanlines flex items-center justify-center px-4">
      <div className="fixed inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse at 50% 0%, rgba(52,211,153,0.06) 0%, transparent 60%)' }} />
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-7 max-w-md w-full relative z-10" style={{ border: '1px solid rgba(52,211,153,0.25)' }}>
        <button onClick={() => router.push('/')} className="pixel-text text-[8px] text-white/30 hover:text-white/60 mb-5 block">← HOME</button>
        <div className="pixel-text text-[8px] text-emerald-300/50 tracking-[0.4em] mb-2">VERIFIABLE REPLAY · 0G STORAGE</div>
        <h1 className="pixel-text text-2xl text-emerald-300 mb-1" style={{ textShadow: '0 0 14px rgba(52,211,153,0.3)' }}>⛓ REPLAY VIEWER</h1>
        <p className="text-white/40 text-sm mb-5">Load a match replay straight from 0G decentralized storage by its root hash.</p>

        <input
          className="arena-input mb-3 text-[12px]"
          placeholder="0x root hash..."
          value={hash}
          onChange={e => setHash(e.target.value.trim())}
          onKeyDown={e => e.key === 'Enter' && load(hash)}
        />
        <button onClick={() => load(hash)} disabled={!hash || status === 'loading'} className="btn-gold pixel-text text-[9px] w-full">
          {status === 'loading' ? 'FETCHING FROM 0G…' : status === 'ok' ? '✓ VERIFIED — LOADING…' : '▶ LOAD REPLAY'}
        </button>

        {status === 'ok' && <div className="pixel-text text-[8px] text-emerald-300 mt-4 text-center">✓ Verified on 0G — opening match…</div>}
        {status === 'error' && (
          <div className="mt-4 text-center">
            <div className="pixel-text text-[8px] text-red-400 mb-2">✕ {err}</div>
            <div className="text-white/30 text-xs">Storage may be unconfigured server-side, or the hash is invalid.</div>
          </div>
        )}
      </motion.div>
    </main>
  )
}

export default function ReplayPage() {
  return (
    <Suspense fallback={<div className="h-screen flex items-center justify-center bg-black"><div className="pixel-text text-arena-cyan animate-pulse">LOADING…</div></div>}>
      <ReplayContent />
    </Suspense>
  )
}
