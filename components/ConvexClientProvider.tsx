'use client'

import { ReactNode } from 'react'
import { ConvexProvider, ConvexReactClient } from 'convex/react'

// Convex is optional: the app runs fully (home, offline, live, dashboard)
// without it. Online game rooms light up once NEXT_PUBLIC_CONVEX_URL is set
// (after running `npx convex dev`).
const url = process.env.NEXT_PUBLIC_CONVEX_URL
const client = url ? new ConvexReactClient(url) : null

export const convexEnabled = !!client

export default function ConvexClientProvider({ children }: { children: ReactNode }) {
  if (!client) return <>{children}</>
  return <ConvexProvider client={client}>{children}</ConvexProvider>
}
