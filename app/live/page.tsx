'use client'

import { useRouter } from 'next/navigation'
import { useLiveMatches, LiveMatch } from '@/contexts/LiveMatchContext'

const FLAG_CSS: Record<string, string> = {
  BRA: 'linear-gradient(90deg,#1f9e3e 0 33%,#ffdf00 33% 66%,#012169 66%)',
  FRA: 'linear-gradient(90deg,#0055a4 0 33%,#ffffff 33% 66%,#ef4135 66%)',
  GER: 'linear-gradient(#111111 0 33%,#dd0000 33% 66%,#ffce00 66%)',
  ESP: 'linear-gradient(#aa151b 0 25%,#f1bf00 25% 75%,#aa151b 75%)',
  ARG: 'linear-gradient(90deg,#6cb4ee 0 33%,#ffffff 33% 66%,#6cb4ee 66%)',
  ENG: 'linear-gradient(#f4f4f4,#f4f4f4)',
  ITA: 'linear-gradient(90deg,#008c45 0 33%,#f4f4f4 33% 66%,#cd212a 66%)',
  POR: 'linear-gradient(90deg,#006600 0 25%,#ff0000 25%)',
  NED: 'linear-gradient(#ae1c28 0 33%,#f4f4f4 33% 66%,#21468b 66%)',
  JPN: 'linear-gradient(#f4f4f4,#f4f4f4)',
  USA: 'linear-gradient(90deg,#3c3b6e 0 33%,#f4f4f4 33% 66%,#b22234 66%)',
  MEX: 'linear-gradient(90deg,#006847 0 33%,#f4f4f4 33% 66%,#ce1126 66%)',
  CRO: 'linear-gradient(#ff0000 0 50%,#f4f4f4 50%)',
  BEL: 'linear-gradient(90deg,#111111 0 33%,#fae042 33% 66%,#ed2939 66%)',
  URU: 'linear-gradient(#f4f4f4,#f4f4f4)',
  MAR: 'linear-gradient(#c1272d 0 50%,#006233 50%)',
}

function getFlag(code: string): string {
  return FLAG_CSS[code] ?? '#2f4068'
}

export default function LivePage() {
  const router = useRouter()
  const { matches } = useLiveMatches()

  const activeMatches = matches.filter(m => !m.finished)
  const finishedMatches = matches.filter(m => m.finished)

  const allMatches = [...activeMatches, ...finishedMatches].slice(0, 6)

  return (
    <div className="zc-page zc-crt">
      <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 9001, opacity: .5, backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='2' height='2'%3E%3Crect width='1' height='1' fill='%23ffffff' fill-opacity='0.05'/%3E%3Crect x='1' y='1' width='1' height='1' fill='%23ffffff' fill-opacity='0.05'/%3E%3C/svg%3E\")" }} />

      <header className="snes-header" style={{ position: 'sticky', top: 0, zIndex: 100, display: 'flex', alignItems: 'center', gap: 14, padding: '12px 18px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }} onClick={() => router.push('/')}>
          <div style={{ width: 30, height: 30, display: 'grid', placeItems: 'center', background: 'linear-gradient(#39ff95,#0fae5c)', border: '3px solid #04210f', boxShadow: 'inset 2px 2px 0 #b6ffd6, inset -2px -2px 0 #067a3e', fontSize: 16 }}>⚽</div>
          <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 13, color: '#2dff8a', textShadow: '2px 2px 0 #04210f', letterSpacing: 1 }}>ZERO CUP</span>
          <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7, color: '#6f7da0', border: '2px solid #2f4068', padding: '3px 5px', letterSpacing: 1 }}>2026</span>
        </div>
        <button onClick={() => router.push('/')} className="snes-btn-sec" style={{ fontSize: 8, padding: '8px 10px' }}>◄ BACK</button>
        <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 10, color: '#ffd23d', textShadow: '2px 2px 0 #5a3a00', letterSpacing: 1 }}>FIND MATCH</span>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
          <button onClick={() => router.push('/dashboard')} className="snes-btn-sec" style={{ fontSize: 8, padding: '8px 9px' }}>MY STATS</button>
          <button onClick={() => router.push('/leaderboard')} className="snes-btn-sec" style={{ fontSize: 8, padding: '8px 9px' }}>RANKINGS</button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: '#2dff8a', border: '3px solid #060a14', background: '#0a1124', boxShadow: 'inset 2px 2px 0 #1c2a4c', padding: '7px 9px' }}>
            <span style={{ width: 8, height: 8, background: '#2dff8a', boxShadow: '0 0 8px #2dff8a', display: 'inline-block' }} />0G
          </div>
        </div>
      </header>

      <main style={{ maxWidth: 1120, margin: '0 auto', padding: '22px 18px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
          <span style={{ width: 11, height: 11, background: '#ff3b5c', boxShadow: '0 0 10px #ff3b5c', animation: 'snes-livedot 1s steps(1) infinite', display: 'inline-block' }} />
          <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 11, color: '#ff3b5c' }}>{activeMatches.length} MATCHES LIVE NOW</span>
          <span style={{ marginLeft: 'auto', fontSize: 18, color: '#7d8aa6' }}>Tap a match to spectate possession by possession.</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          {allMatches.length === 0 ? (
            <div style={{ gridColumn: '1/-1', padding: 40, textAlign: 'center', background: 'linear-gradient(#13233f,#0d1830)', border: '4px solid #060a14', boxShadow: 'inset 3px 3px 0 #2f4068, inset -3px -3px 0 #060a14' }}>
              <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 11, color: '#6f7da0' }}>LOADING MATCHES...</div>
            </div>
          ) : allMatches.map(m => {
            const homeCode = m.teamA?.code ?? 'BRA'
            const awayCode = m.teamB?.code ?? 'FRA'
            const xgH = (m.scoreA * 0.8 + 0.4).toFixed(1)
            const xgA = (m.scoreB * 0.8 + 0.4).toFixed(1)
            const xgHNum = parseFloat(xgH), xgANum = parseFloat(xgA)
            const xgHPct = Math.round(xgHNum / (xgHNum + xgANum + 0.001) * 50)
            const xgAPct = Math.round(xgANum / (xgHNum + xgANum + 0.001) * 50)

            return (
              <div key={m.id} onClick={() => router.push(`/spectate?id=${m.id}`)} style={{ cursor: 'pointer', padding: 16, background: 'linear-gradient(#13233f,#0d1830)', border: '4px solid #060a14', boxShadow: 'inset 3px 3px 0 #2f4068, inset -3px -3px 0 #060a14, 0 6px 0 #04130a' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                  {!m.finished && <span style={{ width: 8, height: 8, background: '#ff3b5c', boxShadow: '0 0 6px #ff3b5c', animation: 'snes-livedot 1s steps(1) infinite', display: 'inline-block' }} />}
                  <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: m.finished ? '#6f7da0' : '#ff3b5c' }}>{m.finished ? 'FT' : `${m.minute ?? 0}'`}</span>
                  <span style={{ marginLeft: 'auto', fontFamily: "'Press Start 2P', monospace", fontSize: 7, color: '#2dff8a', border: '2px solid #0f6b3a', padding: '3px 5px' }}>SPECTATE →</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ width: 30, height: 20, border: '2px solid #060a14', background: getFlag(homeCode), boxShadow: 'inset 1px 1px 0 rgba(255,255,255,.3)', display: 'inline-block' }} />
                    <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 11, color: '#fff' }}>{homeCode}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 10px', background: 'linear-gradient(#cfd9ec,#7c8aa8)', border: '3px solid #060a14', boxShadow: 'inset 1px 1px 0 #fff, inset -1px -1px 0 #4a5670' }}>
                    <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 14, color: '#0a1124' }}>{m.scoreA}</span>
                    <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 10, color: '#4a5670' }}>-</span>
                    <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 14, color: '#0a1124' }}>{m.scoreB}</span>
                  </div>
                  <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'flex-end' }}>
                    <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 11, color: '#fff' }}>{awayCode}</span>
                    <span style={{ width: 30, height: 20, border: '2px solid #060a14', background: getFlag(awayCode), boxShadow: 'inset 1px 1px 0 rgba(255,255,255,.3)', display: 'inline-block' }} />
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12 }}>
                  <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7, color: '#6f7da0' }}>xG</span>
                  <div style={{ flex: 1, height: 12, background: '#0a1124', border: '2px solid #060a14', display: 'flex', overflow: 'hidden' }}>
                    <div style={{ width: `${xgHPct}%`, maxWidth: '50%', background: 'linear-gradient(#39ff95,#0fae5c)' }} />
                  </div>
                  <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: '#2dff8a' }}>{xgH}</span>
                  <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: '#ff8da0' }}>{xgA}</span>
                  <div style={{ flex: 1, height: 12, background: '#0a1124', border: '2px solid #060a14', display: 'flex', justifyContent: 'flex-end', overflow: 'hidden' }}>
                    <div style={{ width: `${xgAPct}%`, maxWidth: '50%', background: 'linear-gradient(#ff6b85,#c41e3e)' }} />
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        <div style={{ marginTop: 22, textAlign: 'center' }}>
          <button onClick={() => router.push('/offline')} className="snes-btn" style={{ fontSize: 10 }}>🎮 PLAY YOUR OWN MATCH</button>
        </div>
      </main>
    </div>
  )
}
