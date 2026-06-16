'use client'

import { motion } from 'framer-motion'
import { BeatKind } from '@/lib/types'

interface Props {
  chance: number          // 0..100
  label: string
  kind: BeatKind
  teamColor: string
  active: boolean         // an attack is in progress
}

// Color ramp: red (cold) → amber → green (hot)
function chanceColor(c: number): string {
  if (c >= 70) return '#00ff88'
  if (c >= 45) return '#ffd700'
  if (c >= 25) return '#ff9d2e'
  return '#ff5050'
}

const KIND_TAG: Record<BeatKind, string> = {
  receive: 'BUILD-UP',
  carry: 'ON THE BALL',
  dribble: 'TAKING HIM ON',
  dribble_fail: 'DISPOSSESSED',
  special_windup: 'SPECIAL MOVE',
  buildup: 'IN THE BOX',
  shot: 'SHOOTING',
  goal: 'GOAL!',
  miss: 'OFF TARGET',
  save: 'SAVED',
}

const R = 34
const CIRC = 2 * Math.PI * R

export default function ProbabilityMeter({ chance, label, kind, teamColor, active }: Props) {
  const c = Math.max(0, Math.min(100, chance))
  const color = kind === 'goal' ? '#00ff88'
    : kind === 'miss' || kind === 'save' || kind === 'dribble_fail' ? '#ff5050'
    : chanceColor(c)
  const dash = CIRC * (1 - c / 100)

  return (
    <div
      className="flex items-center gap-3 px-3 py-2 rounded-md select-none"
      style={{
        background: 'rgba(4,4,12,0.82)',
        border: `1px solid ${active ? color + '66' : 'rgba(255,255,255,0.08)'}`,
        boxShadow: active ? `0 0 18px ${color}33` : 'none',
        backdropFilter: 'blur(6px)',
        transition: 'border-color .2s, box-shadow .2s',
        minWidth: 230,
      }}
    >
      {/* Radial gauge */}
      <div className="relative flex-shrink-0" style={{ width: 84, height: 84 }}>
        <svg width="84" height="84" viewBox="0 0 84 84" style={{ transform: 'rotate(-90deg)' }}>
          <circle cx="42" cy="42" r={R} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="7" />
          <motion.circle
            cx="42" cy="42" r={R} fill="none" stroke={color} strokeWidth="7" strokeLinecap="round"
            strokeDasharray={CIRC}
            animate={{ strokeDashoffset: dash, stroke: color }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <motion.span
            key={Math.round(c)}
            initial={{ scale: 0.7, opacity: 0.4 }}
            animate={{ scale: 1, opacity: 1 }}
            className="pixel-text leading-none"
            style={{ color, fontSize: 15, textShadow: `0 0 10px ${color}88` }}
          >
            {Math.round(c)}
          </motion.span>
          <span className="pixel-text leading-none mt-1" style={{ color: '#ffffff55', fontSize: 6 }}>
            xG %
          </span>
        </div>
      </div>

      {/* Label */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 mb-1">
          <span
            className="inline-block rounded-sm"
            style={{ width: 6, height: 6, background: teamColor, boxShadow: `0 0 6px ${teamColor}` }}
          />
          <span className="pixel-text tracking-widest" style={{ fontSize: 7, color }}>
            {KIND_TAG[kind] ?? 'PLAY'}
          </span>
        </div>
        <motion.div
          key={label}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-white/80 leading-snug"
          style={{ fontSize: 13 }}
        >
          {label}
        </motion.div>
      </div>
    </div>
  )
}
