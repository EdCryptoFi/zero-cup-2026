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

// ── Agent picker modal ─────────────────────────────────────────────
function AgentPicker({ title, color, onPick, onCancel }: {
  title: string; color: string; onPick: (p: Player, t: Team) => void; onCancel: () => void
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
        className="glass-card p-5 max-w-md w-full max-h-[85vh] overflow-y-auto" style={{ border: `2px solid ${color}55` }}>
        <div className="flex items-center justify-between mb-3">
          <div className="pixel-text text-[10px]" style={{ color }}>{title}</div>
          <button onClick={onCancel} className="pixel-text text-[8px] text-white/30 hover:text-white/60">✕ CANCEL</button>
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

  // Host computes the shared result once the room fills.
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
      <div className="glass-card p-8 text-center">
        <div className="pixel-text text-[9px] text-white/30 mb-4">REGISTER TO PLAY ONLINE</div>
        <button onClick={() => router.push('/offline')} className="btn-primary pixel-text text-[8px]">← CREATE ACCOUNT</button>
      </div>
    )
  }

  // In a room you created/joined
  if (myRoomId && room) {
    const ready = !!room.resultJson
    return (
      <div className="glass-card p-6 text-center" style={{ border: '2px solid rgba(0,245,255,0.25)' }}>
        <div className="pixel-text text-[8px] text-white/30 mb-4">{role === 'host' ? 'YOUR ROOM' : 'JOINED ROOM'}</div>
        <div className="flex items-center justify-center gap-5 mb-5">
          <div className="text-center">
            <div className="text-3xl">{room.hostFlag}</div>
            <div className="pixel-text text-[9px] text-arena-cyan mt-1">{room.hostPlayerName}</div>
            <div className="pixel-text text-[7px] text-white/30">{room.hostName}</div>
          </div>
          <div className="pixel-text text-arena-gold text-xl glow-gold">VS</div>
          <div className="text-center">
            <div className="text-3xl">{room.guestFlag ?? '❓'}</div>
            <div className="pixel-text text-[9px] text-arena-purple mt-1">{room.guestPlayerName ?? 'WAITING...'}</div>
            <div className="pixel-text text-[7px] text-white/30">{room.guestName ?? ''}</div>
          </div>
        </div>
        {ready ? (
          <button onClick={watch} className="btn-gold pixel-text text-[10px]" style={{ width: 'auto', padding: '12px 28px' }}>▶ WATCH MATCH</button>
        ) : room.status === 'full' ? (
          <div className="pixel-text text-[8px] text-arena-cyan animate-pulse">SIMULATING MATCH...</div>
        ) : (
          <div className="pixel-text text-[8px] text-white/40 animate-pulse">WAITING FOR OPPONENT TO JOIN...</div>
        )}
        <div className="mt-5">
          <button onClick={() => { setMyRoomId(null); setRole(null) }} className="pixel-text text-[7px] text-white/25 hover:text-white/50">← LEAVE ROOM</button>
        </div>
      </div>
    )
  }

  return (
    <>
      <div className="flex items-center justify-between mb-4">
        <div className="pixel-text text-[8px] text-white/40 tracking-widest">OPEN ROOMS</div>
        <button onClick={() => setPicking({ mode: 'create' })} className="btn-gold pixel-text text-[8px]" style={{ width: 'auto', padding: '8px 18px' }}>
          ＋ CREATE ROOM
        </button>
      </div>

      {rooms === undefined ? (
        <div className="glass-card p-8 text-center pixel-text text-[9px] text-arena-cyan animate-pulse">CONNECTING...</div>
      ) : openRooms.length === 0 ? (
        <div className="glass-card p-8 text-center">
          <div className="pixel-text text-[9px] text-white/25 mb-2">NO OPEN ROOMS</div>
          <div className="text-white/20 text-sm">Create one and wait for a challenger.</div>
        </div>
      ) : (
        <div className="space-y-3">
          {openRooms.map(r => (
            <motion.div key={r._id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
              className="glass-card p-4 flex items-center gap-3" style={{ border: '1px solid rgba(0,245,255,0.15)' }}>
              <span className="text-2xl">{r.hostFlag}</span>
              <div className="flex-1 min-w-0">
                <div className="pixel-text text-[9px] text-white truncate">{r.hostPlayerName}</div>
                <div className="pixel-text text-[7px] text-white/30">HOST: {r.hostName}</div>
              </div>
              <button onClick={() => setPicking({ mode: 'join', id: r._id })}
                className="pixel-text text-[8px] px-4 py-2 rounded" style={{ background: 'rgba(0,245,255,0.1)', border: '1px solid rgba(0,245,255,0.3)', color: '#34d0ff' }}>
                JOIN →
              </button>
            </motion.div>
          ))}
        </div>
      )}

      <AnimatePresence>
        {picking && (
          <AgentPicker
            title={picking.mode === 'create' ? 'CREATE ROOM — PICK AGENT' : 'JOIN ROOM — PICK AGENT'}
            color={picking.mode === 'create' ? '#fbbf24' : '#34d0ff'}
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
    <div className="glass-card p-7" style={{ border: '1px solid rgba(255,215,0,0.25)' }}>
      <div className="pixel-text text-[10px] text-arena-gold mb-3">⚙ ONLINE ROOMS NEED CONVEX</div>
      <p className="text-white/50 text-sm leading-relaxed mb-4">
        Real-time game rooms run on Convex. To switch them on, run this once in the project folder:
      </p>
      <pre className="bg-black/50 rounded p-3 text-[12px] text-emerald-300/90 overflow-x-auto mb-4 leading-relaxed">npm i convex
npx convex dev   # logs in, creates the project, sets NEXT_PUBLIC_CONVEX_URL</pre>
      <p className="text-white/40 text-sm leading-relaxed mb-5">
        Convex auto-generates the API and pushes the room functions. Once <span className="text-white/70">NEXT_PUBLIC_CONVEX_URL</span> is set,
        this page becomes live — create a room, share the page, and a friend can join and play your agent.
      </p>
      <button onClick={() => router.push('/offline')} className="btn-primary pixel-text text-[8px]">⚽ PLAY OFFLINE INSTEAD</button>
    </div>
  )
}

export default function RoomsPage() {
  const router = useRouter()
  return (
    <main className="min-h-screen relative scanlines">
      <div className="fixed inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse at 50% 0%, rgba(255,80,96,0.05) 0%, transparent 60%)' }} />
      <div className="relative z-10 max-w-2xl mx-auto px-4 py-8">
        <button onClick={() => router.push('/')} className="pixel-text text-[8px] text-white/30 hover:text-white/60 mb-6 block">← HOME</button>
        <div className="pixel-text text-[8px] text-arena-cyan/40 tracking-[0.4em] mb-2">ZERO CUP 2026 · ONLINE</div>
        <h1 className="pixel-text text-3xl text-arena-gold glow-gold mb-1">GAME ROOMS</h1>
        <p className="text-white/30 text-sm mb-8">Create a match, a friend joins, you both watch your agents settle it.</p>
        {convexEnabled ? <RoomsLive /> : <NotConfigured />}
      </div>
    </main>
  )
}
