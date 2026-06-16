'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { useQuery, useMutation } from 'convex/react'
import { anyApi } from 'convex/server'
import { useAccount } from '@/contexts/AccountContext'
import { TEAMS, getPlayerById, getTeamByPlayerCode } from '@/lib/players-data'
import { runMatch } from '@/lib/match-engine'
import { Player, Team } from '@/lib/types'
import TeamGrid from '@/components/TeamGrid'
import { convexEnabled } from '@/components/ConvexClientProvider'

function AgentPicker({ title, color, onPick, onCancel }: {
  title: string; color: string; onPick: (p: Player, t: Team) => void; onCancel: () => void
}) {
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(6px)', padding: 16 }}>
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
        className="snes-card" style={{ padding: 22, maxWidth: 500, width: '100%', maxHeight: '88vh', overflowY: 'auto', border: `4px solid ${color}55` }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 11, color }}>{title}</div>
          <button onClick={onCancel} style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 9, color: '#6f7da0', background: 'none', border: 'none', cursor: 'pointer' }}>✕ CANCEL</button>
        </div>
        <TeamGrid teams={TEAMS} selectedPlayer={null} onSelect={onPick} label="PICK YOUR AGENT" labelColor={color} />
      </motion.div>
    </div>
  )
}

function RoomsLive() {
  const router = useRouter()
  const { account } = useAccount()

  const rooms = useQuery(anyApi.rooms.listOpen, {}) as any[] | undefined
  const createRoom = useMutation(anyApi.rooms.create)
  const joinRoom = useMutation(anyApi.rooms.join)
  const setResult = useMutation(anyApi.rooms.setResult)
  const finishRoom = useMutation(anyApi.rooms.finish)

  const [myRoomId, setMyRoomId] = useState<string | null>(null)
  const [role, setRole] = useState<'host' | 'guest' | null>(null)
  const [picking, setPicking] = useState<null | { mode: 'create' } | { mode: 'join'; id: string }>(null)
  const computedRef = useRef(false)

  const room = useQuery(anyApi.rooms.get, myRoomId ? { id: myRoomId } : 'skip') as any

  useEffect(() => {
    if (role !== 'host' || !room || computedRef.current) return
    if (room.status === 'full' && !room.resultJson) {
      const hp = getPlayerById(room.hostPlayerId); const gp = getPlayerById(room.guestPlayerId)
      const ht = hp && getTeamByPlayerCode(hp.teamCode); const gt = gp && getTeamByPlayerCode(gp.teamCode)
      if (hp && gp && ht && gt) {
        computedRef.current = true
        const result = runMatch(hp, ht, gp, gt)
        setResult({ id: room._id, resultJson: JSON.stringify(result) })
      }
    }
  }, [role, room, setResult])

  function watch() {
    if (!room?.resultJson) return
    try {
      sessionStorage.setItem('zc_shared_result', room.resultJson)
      sessionStorage.setItem('zc_shared_me', role === 'guest' ? 'B' : 'A')
      if (role === 'host') finishRoom({ id: room._id })
      router.push('/match?shared=1')
    } catch { /* ignore */ }
  }

  async function handlePick(p: Player, t: Team) {
    const name = account?.name ?? 'PLAYER'
    if (picking?.mode === 'create') {
      const id = await createRoom({
        hostName: name, hostPlayerId: p.id, hostTeamCode: t.code, hostFlag: t.flag, hostPlayerName: p.shortName,
      })
      setMyRoomId(id as string); setRole('host'); computedRef.current = false
    } else if (picking?.mode === 'join') {
      await joinRoom({
        id: picking.id, guestName: name, guestPlayerId: p.id, guestTeamCode: t.code, guestFlag: t.flag, guestPlayerName: p.shortName,
      })
      setMyRoomId(picking.id); setRole('guest')
    }
    setPicking(null)
  }

  const openRooms = (rooms ?? []).filter(r => r.status === 'open' && r._id !== myRoomId)

  if (!account) {
    return (
      <div className="snes-card" style={{ padding: 40, textAlign: 'center' }}>
        <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 14, color: '#6f7da0', marginBottom: 20 }}>REGISTER TO PLAY ONLINE</div>
        <button onClick={() => router.push('/offline')} className="snes-btn" style={{ fontSize: 11 }}>← CREATE ACCOUNT</button>
      </div>
    )
  }

  if (myRoomId && room) {
    const ready = !!room.resultJson
    return (
      <div className="snes-card" style={{ padding: 40, textAlign: 'center' }}>
        <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 10, color: '#6f7da0', marginBottom: 20, letterSpacing: 2 }}>{role === 'host' ? 'YOUR ROOM' : 'JOINED ROOM'}</div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 40, marginBottom: 30 }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 48 }}>{room.hostFlag}</div>
            <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 12, color: '#2dff8a', marginTop: 8 }}>{room.hostPlayerName}</div>
            <div style={{ fontFamily: "'VT323', monospace", fontSize: 18, color: '#6f7da0' }}>{room.hostName}</div>
          </div>
          <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 28, color: '#ffd23d', textShadow: '3px 3px 0 #5a3a00' }}>VS</div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 48 }}>{room.guestFlag ?? '❓'}</div>
            <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 12, color: '#ff8da0', marginTop: 8 }}>{room.guestPlayerName ?? 'WAITING...'}</div>
            <div style={{ fontFamily: "'VT323', monospace", fontSize: 18, color: '#6f7da0' }}>{room.guestName ?? ''}</div>
          </div>
        </div>
        {ready ? (
          <button onClick={watch} className="snes-btn" style={{ fontSize: 13, padding: '18px 36px' }}>▶ WATCH MATCH</button>
        ) : room.status === 'full' ? (
          <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 11, color: '#3ad8ff' }} className="animate-pulse">SIMULATING MATCH...</div>
        ) : (
          <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 10, color: '#6f7da0' }} className="animate-pulse">WAITING FOR OPPONENT TO JOIN...</div>
        )}
        <div style={{ marginTop: 24 }}>
          <button onClick={() => { setMyRoomId(null); setRole(null) }} style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: '#6f7da0', background: 'none', border: 'none', cursor: 'pointer' }}>← LEAVE ROOM</button>
        </div>
      </div>
    )
  }

  return (
    <>
      {/* Create room + open rooms */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr', gap: 16, alignItems: 'start' }}>
        <div style={{ padding: 18, background: 'linear-gradient(#13233f,#0d1830)', border: '4px solid #060a14', boxShadow: 'inset 3px 3px 0 #2f4068, inset -3px -3px 0 #060a14, 0 6px 0 #04130a' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
            <span style={{ fontSize: 16 }}>🚪</span>
            <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 10, color: '#2dff8a' }}>CREATE ROOM</span>
            <span style={{ marginLeft: 'auto', fontFamily: "'Press Start 2P', monospace", fontSize: 7, color: '#ffd23d', border: '2px solid #5a3a00', padding: '3px 5px' }}>BETA</span>
          </div>
          <p style={{ fontSize: 17, color: '#9fb0d0', lineHeight: 1.3, margin: '0 0 16px' }}>
            Spin up a private match. Share the code, a friend joins, you both watch your agents settle it live on 0G.
          </p>
          <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7, color: '#6f7da0', marginBottom: 6 }}>YOUR ROOM CODE</div>
          <div style={{ display: 'flex', gap: 6, marginBottom: 16 }}>
            <div style={{ flex: 1, fontFamily: "'Press Start 2P', monospace", fontSize: 18, color: '#ffd23d', letterSpacing: 4, textAlign: 'center', padding: 12, background: '#0a1124', border: '3px solid #060a14', boxShadow: 'inset 2px 2px 0 #1c2a4c' }}>ZC-????</div>
            <button className="snes-btn-sec" style={{ fontSize: 8, padding: '0 12px' }}>COPY</button>
          </div>
          <button onClick={() => setPicking({ mode: 'create' })} className="snes-btn" style={{ width: '100%', fontSize: 11, padding: 14 }}>
            + CREATE &amp; PICK SQUAD
          </button>
        </div>

        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 10, color: '#cfe0ff' }}>OPEN ROOMS</span>
            <span style={{ fontSize: 16, color: '#7d8aa6' }}>— join one in progress</span>
          </div>

          {rooms === undefined ? (
            <div style={{ padding: 30, textAlign: 'center', background: 'linear-gradient(#13233f,#0d1830)', border: '4px solid #060a14', boxShadow: 'inset 3px 3px 0 #2f4068, inset -3px -3px 0 #060a14' }}>
              <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 11, color: '#3ad8ff' }}>CONNECTING...</div>
            </div>
          ) : openRooms.length === 0 ? (
            <div style={{ padding: 30, textAlign: 'center', background: 'linear-gradient(#13233f,#0d1830)', border: '4px solid #060a14', boxShadow: 'inset 3px 3px 0 #2f4068, inset -3px -3px 0 #060a14' }}>
              <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 12, color: '#6f7da0', marginBottom: 10 }}>NO OPEN ROOMS</div>
              <div style={{ fontSize: 20, color: '#4a5670' }}>Create one and wait for a challenger.</div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {openRooms.map(r => (
                <div key={r._id} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: 14, background: 'linear-gradient(#13233f,#0d1830)', border: '4px solid #060a14', boxShadow: 'inset 3px 3px 0 #2f4068, inset -3px -3px 0 #060a14' }}>
                  <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 13, color: '#ffd23d', letterSpacing: 2 }}>????</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 24 }}>{r.hostFlag}</span>
                    <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: '#ffd23d' }}>VS</span>
                    <span style={{ fontSize: 24 }}>❓</span>
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 17, color: '#cfe0ff' }}>host: {r.hostName}</div>
                    <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7, color: '#2dff8a', marginTop: 4 }}>● WAITING</div>
                  </div>
                  <button onClick={() => setPicking({ mode: 'join', id: r._id })} className="snes-btn" style={{ fontSize: 9, padding: '10px 12px' }}>JOIN →</button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {picking && (
          <AgentPicker
            title={picking.mode === 'create' ? 'CREATE ROOM — PICK AGENT' : 'JOIN ROOM — PICK AGENT'}
            color={picking.mode === 'create' ? '#ffd23d' : '#3ad8ff'}
            onPick={handlePick} onCancel={() => setPicking(null)}
          />
        )}
      </AnimatePresence>
    </>
  )
}

function NotConfigured() {
  const router = useRouter()
  return (
    <div className="snes-card" style={{ padding: 32 }}>
      <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 13, color: '#ffd23d', marginBottom: 16 }}>⚙ ONLINE ROOMS NEED CONVEX</div>
      <p style={{ fontFamily: "'VT323', monospace", fontSize: 20, color: '#9fb0d0', lineHeight: 1.4, marginBottom: 18 }}>
        Real-time game rooms run on Convex. To switch them on, run this once in the project folder:
      </p>
      <pre style={{ background: '#0a1124', border: '3px solid #060a14', boxShadow: 'inset 2px 2px 0 #1c2a4c', padding: 16, fontSize: 14, color: '#2dff8a', overflowX: 'auto', marginBottom: 18, lineHeight: 1.8 }}>npm i convex{'\n'}npx convex dev</pre>
      <button onClick={() => router.push('/offline')} className="snes-btn" style={{ fontSize: 10 }}>⚽ PLAY OFFLINE INSTEAD</button>
    </div>
  )
}

export default function RoomsPage() {
  const router = useRouter()
  return (
    <div className="zc-page zc-crt">
      <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 9001, opacity: .5, backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='2' height='2'%3E%3Crect width='1' height='1' fill='%23ffffff' fill-opacity='0.05'/%3E%3Crect x='1' y='1' width='1' height='1' fill='%23ffffff' fill-opacity='0.05'/%3E%3C/svg%3E\")" }} />

      <header className="snes-header" style={{ position: 'sticky', top: 0, zIndex: 100, display: 'flex', alignItems: 'center', gap: 14, padding: '12px 18px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }} onClick={() => router.push('/')}>
          <div style={{ width: 30, height: 30, display: 'grid', placeItems: 'center', background: 'linear-gradient(#39ff95,#0fae5c)', border: '3px solid #04210f', boxShadow: 'inset 2px 2px 0 #b6ffd6, inset -2px -2px 0 #067a3e', fontSize: 16 }}>⚽</div>
          <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 13, color: '#2dff8a', textShadow: '2px 2px 0 #04210f', letterSpacing: 1 }}>ZERO CUP</span>
        </div>
        <button onClick={() => router.push('/')} className="snes-btn-sec" style={{ fontSize: 8, padding: '8px 10px' }}>◄ BACK</button>
        <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 10, color: '#ffd23d', textShadow: '2px 2px 0 #5a3a00', letterSpacing: 1 }}>GAME ROOMS</span>
        <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7, color: '#ffd23d', border: '2px solid #5a3a00', padding: '3px 5px' }}>BETA</span>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
          <button onClick={() => router.push('/dashboard')} className="snes-btn-sec" style={{ fontSize: 8, padding: '8px 9px' }}>MY STATS</button>
          <button onClick={() => router.push('/leaderboard')} className="snes-btn-sec" style={{ fontSize: 8, padding: '8px 9px' }}>RANKINGS</button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontFamily: "'Press Start 2P', monospace", fontSize: 8, color: '#2dff8a', border: '3px solid #060a14', background: '#0a1124', boxShadow: 'inset 2px 2px 0 #1c2a4c', padding: '7px 9px' }}>
            <span style={{ width: 8, height: 8, background: '#2dff8a', boxShadow: '0 0 8px #2dff8a', display: 'inline-block' }} />0G
          </div>
        </div>
      </header>

      <main style={{ maxWidth: 1120, margin: '0 auto', padding: '22px 18px' }}>
        {convexEnabled ? <RoomsLive /> : <NotConfigured />}
      </main>
    </div>
  )
}
