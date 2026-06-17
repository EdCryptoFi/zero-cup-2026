'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

export type ZGEvent = {
  id: number
  type: 'ai' | 'storage'
  status: 'pending' | 'done' | 'error'
  message: string
}

// Global in-memory bus — works across components without context
const _listeners: ((e: ZGEvent) => void)[] = []
let _id = 0

export function zgEmit(event: Omit<ZGEvent, 'id'>) {
  const e: ZGEvent = { ...event, id: ++_id }
  _listeners.forEach(l => l(e))
}

export default function ZeroGFeed() {
  const [events, setEvents] = useState<ZGEvent[]>([])

  useEffect(() => {
    const handler = (e: ZGEvent) => {
      setEvents(prev => {
        // Update existing pending event of same type, or prepend new
        const idx = prev.findIndex(x => x.type === e.type && x.status === 'pending')
        if (idx >= 0 && e.status !== 'pending') {
          const next = [...prev]
          next[idx] = e
          return next
        }
        return [e, ...prev].slice(0, 6)
      })
    }
    _listeners.push(handler)
    // Auto-clear done events after 4s
    const interval = setInterval(() => {
      setEvents(prev => prev.filter(e => e.status === 'pending' || Date.now() - e.id < 4000 * 1000))
    }, 4000)
    return () => {
      _listeners.splice(_listeners.indexOf(handler), 1)
      clearInterval(interval)
    }
  }, [])

  if (events.length === 0) return null

  return (
    <div className="absolute top-3 right-3 z-20 pointer-events-none" style={{ width: 360, display: 'flex', flexDirection: 'column', gap: 6 }}>
      <AnimatePresence mode="popLayout">
        {events.map(e => (
          <motion.div
            key={e.id}
            initial={{ opacity: 0, x: 20, scale: 0.95 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 20, scale: 0.9 }}
            transition={{ duration: 0.18 }}
            style={{
              background: 'rgba(2,6,24,0.95)',
              border: `2px solid ${
                e.status === 'done' ? 'rgba(52,211,153,0.65)'
                : e.status === 'error' ? 'rgba(239,68,68,0.55)'
                : 'rgba(99,102,241,0.55)'
              }`,
              borderRadius: 4,
              padding: '10px 14px',
              boxShadow: `0 0 12px ${
                e.status === 'done' ? 'rgba(52,211,153,0.15)'
                : e.status === 'error' ? 'rgba(239,68,68,0.10)'
                : 'rgba(99,102,241,0.15)'
              }`,
            }}
          >
            <div style={{
              fontFamily: "'Press Start 2P', monospace",
              fontSize: 10,
              color: e.type === 'ai' ? '#a78bfa' : '#34d399',
              marginBottom: 6,
              letterSpacing: 0.5,
            }}>
              {e.type === 'ai' ? '⚡ 0G AI' : '⛓ 0G STORAGE'}
              {e.status === 'pending' && (
                <span style={{ color: '#6366f1', marginLeft: 6 }}>●●●</span>
              )}
              {e.status === 'done' && (
                <span style={{ color: '#34d399', marginLeft: 6 }}>✓</span>
              )}
            </div>
            <div style={{
              fontFamily: 'monospace',
              fontSize: 14,
              color: e.status === 'done' ? '#86efac'
                : e.status === 'error' ? '#fca5a5'
                : '#c4b5fd',
              lineHeight: 1.4,
            }}>
              {e.message}
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
