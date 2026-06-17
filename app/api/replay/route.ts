import { NextRequest, NextResponse } from 'next/server'
import { saveMatchResult, downloadFromStorage } from '@/lib/0g-storage'
import { checkRateLimit, rateLimitResponse } from '@/lib/rate-limit'
import { validateReplayRequest, validateStorageHash, ValidationError } from '@/lib/validate'

export const maxDuration = 60  // 0G storage upload can take ~30s

const MAX_BODY_BYTES = 256_000  // 256 KB max replay JSON

// 🔒 SEGURANÇA: GET — download replay by hash, rate limited to prevent 0G indexer abuse
export async function GET(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'
  if (!checkRateLimit(ip, 'replay-get', { windowMs: 60_000, max: 20 })) {
    return rateLimitResponse()
  }

  try {
    // 🔒 SEGURANÇA [VULN-5]: validate hash format before passing to 0G SDK — prevents SSRF
    const rawHash = new URL(req.url).searchParams.get('hash')
    const hash = validateStorageHash(rawHash)

    const result = await downloadFromStorage(hash)
    if (!result) return NextResponse.json({ stored: false }, { status: 404 })
    return NextResponse.json({ stored: true, result })

  } catch (e) {
    if (e instanceof ValidationError) {
      console.warn('[/api/replay GET] validation:', e.message, { ip })
      return NextResponse.json({ error: 'Invalid hash' }, { status: 400 })
    }
    console.error('[/api/replay GET] error:', e instanceof Error ? e.message : e)
    return NextResponse.json({ stored: false }, { status: 500 })
  }
}

// 🔒 SEGURANÇA: POST — upload replay to 0G, strictly rate limited to prevent storage cost abuse
export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'

  // 🔒 SEGURANÇA [VULN-1]: tight rate limit — prevents draining 0G wallet (3 uploads/min/IP)
  if (!checkRateLimit(ip, 'replay-post', { windowMs: 60_000, max: 3 })) {
    return rateLimitResponse()
  }

  // 🔒 SEGURANÇA [VULN-2]: body size limit — prevents arbitrarily large 0G uploads
  const contentLength = Number(req.headers.get('content-length') ?? 0)
  if (contentLength > MAX_BODY_BYTES) {
    return NextResponse.json({ error: 'Payload too large' }, { status: 413 })
  }

  try {
    const raw = await req.json()

    // 🔒 SEGURANÇA [VULN-3]: schema validation — rejects unexpected fields
    const { result } = validateReplayRequest(raw)

    // Cast validated result — schema validation already confirmed id field exists
    const rootHash = await saveMatchResult(result as unknown as import('@/lib/types').MatchResult)
    if (!rootHash) return NextResponse.json({ stored: false })
    return NextResponse.json({ stored: true, rootHash })

  } catch (e) {
    if (e instanceof ValidationError) {
      console.warn('[/api/replay POST] validation:', e.message, { ip })
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
    }
    // 🔒 SEGURANÇA [VULN-4]: no internal error details exposed to caller
    console.error('[/api/replay POST] error:', e instanceof Error ? e.message : e)
    return NextResponse.json({ stored: false }, { status: 500 })
  }
}
