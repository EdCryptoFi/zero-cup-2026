import { defineSchema, defineTable } from 'convex/server'
import { v } from 'convex/values'

// Game rooms for online agent-vs-agent matches.
// A host opens a room (picks an agent); a guest joins (picks an agent); the
// host computes the deterministic match result once and writes it, so both
// players watch the exact same game.
export default defineSchema({
  rooms: defineTable({
    hostName: v.string(),
    hostPlayerId: v.string(),
    hostTeamCode: v.string(),
    hostFlag: v.string(),
    hostPlayerName: v.string(),
    guestName: v.optional(v.string()),
    guestPlayerId: v.optional(v.string()),
    guestTeamCode: v.optional(v.string()),
    guestFlag: v.optional(v.string()),
    guestPlayerName: v.optional(v.string()),
    status: v.string(),            // 'open' | 'full' | 'playing' | 'finished'
    resultJson: v.optional(v.string()),
    createdAt: v.number(),
  }).index('by_status', ['status']),
})
