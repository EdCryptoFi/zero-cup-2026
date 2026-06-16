import { NextRequest, NextResponse } from 'next/server'
import { MatchResult } from '@/lib/types'
import { saveMatchResult, downloadFromStorage } from '@/lib/0g-storage'

// Fetch a stored replay by its 0G root hash: GET /api/replay?hash=0x...
export async function GET(req: NextRequest) {
  const hash = new URL(req.url).searchParams.get('hash')
  if (!hash) return NextResponse.json({ stored: false, error: 'no hash' }, { status: 400 })
  const result = await downloadFromStorage(hash)
  if (!result) return NextResponse.json({ stored: false }, { status: 404 })
  return NextResponse.json({ stored: true, result })
}

// Persist a finished match replay to 0G decentralized storage.
// Returns the storage root hash (a verifiable content address) when the
// server is configured with ZG_PRIVATE_KEY + ZG_STORAGE_RPC; otherwise
// responds with stored:false so the UI can degrade gracefully.
export async function POST(req: NextRequest) {
  try {
    const { result }: { result: MatchResult } = await req.json()
    if (!result?.id) {
      return NextResponse.json({ stored: false, error: 'invalid result' }, { status: 400 })
    }

    const rootHash = await saveMatchResult(result)
    if (!rootHash) {
      return NextResponse.json({ stored: false })
    }
    return NextResponse.json({ stored: true, rootHash })
  } catch (e) {
    return NextResponse.json({ stored: false, error: String(e) }, { status: 500 })
  }
}
