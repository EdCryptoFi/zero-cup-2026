import { mutation, query } from './_generated/server'
import { v } from 'convex/values'

const STALE_MS = 1000 * 60 * 30  // 30 min

// List joinable + recently active rooms (most recent first).
export const listOpen = query({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db.query('rooms').order('desc').take(50)
    const cutoff = Date.now() - STALE_MS
    return rows.filter(r => r.createdAt > cutoff)
  },
})

export const get = query({
  args: { id: v.id('rooms') },
  handler: async (ctx, { id }) => ctx.db.get(id),
})

export const create = mutation({
  args: {
    hostName: v.string(), hostPlayerId: v.string(), hostTeamCode: v.string(),
    hostFlag: v.string(), hostPlayerName: v.string(),
  },
  handler: async (ctx, a) => {
    return await ctx.db.insert('rooms', {
      ...a, status: 'open', createdAt: Date.now(),
    })
  },
})

export const join = mutation({
  args: {
    id: v.id('rooms'),
    guestName: v.string(), guestPlayerId: v.string(), guestTeamCode: v.string(),
    guestFlag: v.string(), guestPlayerName: v.string(),
  },
  handler: async (ctx, { id, ...g }) => {
    const room = await ctx.db.get(id)
    if (!room) throw new Error('room not found')
    if (room.status !== 'open') throw new Error('room not open')
    await ctx.db.patch(id, { ...g, status: 'full' })
  },
})

// Host posts the computed match result; room moves to 'playing'.
export const setResult = mutation({
  args: { id: v.id('rooms'), resultJson: v.string() },
  handler: async (ctx, { id, resultJson }) => {
    await ctx.db.patch(id, { resultJson, status: 'playing' })
  },
})

export const finish = mutation({
  args: { id: v.id('rooms') },
  handler: async (ctx, { id }) => { await ctx.db.patch(id, { status: 'finished' }) },
})

export const remove = mutation({
  args: { id: v.id('rooms') },
  handler: async (ctx, { id }) => { await ctx.db.delete(id) },
})
