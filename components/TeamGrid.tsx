'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Team, Player } from '@/lib/types'

interface TeamGridProps {
  teams: Team[]
  selectedPlayer: Player | null
  onSelect: (player: Player, team: Team) => void
  label: string
  labelColor: string
}

export default function TeamGrid({ teams, selectedPlayer, onSelect, label, labelColor }: TeamGridProps) {
  const [expandedTeam, setExpandedTeam] = useState<string | null>(null)

  return (
    <div>
      <div className="pixel-text text-[12px] tracking-widest mb-4" style={{ color: labelColor }}>
        ▸ {label}
      </div>

      {/* Selected player banner */}
      <AnimatePresence>
        {selectedPlayer && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mb-4 px-4 py-3 rounded flex items-center gap-3"
            style={{ background: `${labelColor}18`, border: `1px solid ${labelColor}44` }}
          >
            <span className="text-3xl">{teams.find(t => t.code === selectedPlayer.teamCode)?.flag}</span>
            <div>
              <div className="pixel-text text-[13px]" style={{ color: labelColor }}>{selectedPlayer.shortName}</div>
              <div className="pixel-text text-[9px] text-white/30 mt-1">{selectedPlayer.teamCode} · OVR {selectedPlayer.overall}</div>
            </div>
            {selectedPlayer.isStar && (
              <span className="pixel-text text-[9px] ml-auto" style={{ color: '#FFD700' }}>★ STAR</span>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Teams grid */}
      <div className="grid grid-cols-4 gap-2 mb-3">
        {teams.map(team => (
          <div key={team.code}>
            <button
              onClick={() => setExpandedTeam(expandedTeam === team.code ? null : team.code)}
              className="w-full p-3 rounded text-center transition-all hover:scale-105"
              style={{
                background: expandedTeam === team.code ? `${team.primaryColor}22` : 'rgba(0,0,0,0.4)',
                border: `1px solid ${expandedTeam === team.code ? team.primaryColor : 'rgba(255,255,255,0.08)'}`,
              }}
            >
              <div className="text-3xl leading-none mb-1.5">{team.flag}</div>
              <div className="pixel-text text-[9px] text-white/60">{team.code}</div>
            </button>
          </div>
        ))}
      </div>

      {/* Player list for expanded team */}
      <AnimatePresence>
        {expandedTeam && (() => {
          const team = teams.find(t => t.code === expandedTeam)!
          return (
            <motion.div
              key={expandedTeam}
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="rounded overflow-hidden"
              style={{ border: `1px solid ${team.primaryColor}44` }}
            >
              <div
                className="px-4 py-3 flex items-center gap-3"
                style={{ background: `${team.primaryColor}22` }}
              >
                <span className="text-2xl">{team.flag}</span>
                <span className="pixel-text text-[11px] text-white/70">{team.name}</span>
              </div>
              {team.players.map(player => {
                const isSelected = selectedPlayer?.id === player.id
                return (
                  <button
                    key={player.id}
                    onClick={() => onSelect(player, team)}
                    className="w-full px-4 py-3.5 flex items-center gap-3 transition-all text-left border-t border-white/5"
                    style={{
                      background: isSelected ? `${team.primaryColor}33` : 'rgba(0,0,0,0.3)',
                    }}
                  >
                    {/* Player stats bars */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="pixel-text text-[12px] font-bold text-white truncate">
                          {player.shortName}
                        </span>
                        {player.isStar && <span className="pixel-text text-[10px] text-yellow-400 flex-shrink-0">★</span>}
                        <span className="pixel-text text-[9px] text-white/30 ml-auto flex-shrink-0">{player.position}</span>
                      </div>
                      <div className="grid grid-cols-5 gap-1">
                        {[
                          { k: 'PAC', v: player.pace },
                          { k: 'SHO', v: player.shooting },
                          { k: 'DRI', v: player.dribbling },
                          { k: 'PAS', v: player.passing },
                          { k: 'PHY', v: player.physical },
                        ].map(({ k, v }) => (
                          <div key={k} className="text-center">
                            <div className="pixel-text text-[8px] text-white/25 mb-0.5">{k}</div>
                            <div
                              className="pixel-text text-[11px] font-bold"
                              style={{ color: v >= 90 ? '#FFD700' : v >= 80 ? '#00ff88' : 'rgba(255,255,255,0.7)' }}
                            >
                              {v}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* OVR badge */}
                    <div
                      className="pixel-text text-[13px] font-bold px-3 py-2 rounded flex-shrink-0"
                      style={{
                        background: isSelected ? team.primaryColor : 'rgba(255,255,255,0.08)',
                        color: isSelected ? '#000' : team.primaryColor,
                      }}
                    >
                      {player.overall}
                    </div>
                  </button>
                )
              })}
            </motion.div>
          )
        })()}
      </AnimatePresence>
    </div>
  )
}
