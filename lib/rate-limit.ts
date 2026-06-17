// 🔒 SEGURANÇA: In-memory rate limiter (IP-based). For production use Redis.
interface Bucket { count: number; resetAt: number }
const buckets = new Map<string, Bucket>()

export interface RateLimitOptions {
  windowMs: number   // time window in ms
  max: number        // max requests per window
}

export function checkRateLimit(ip: string, key: string, opts: RateLimitOptions): boolean {
  const id = `${key}:${ip}`
  const now = Date.now()
  const bucket = buckets.get(id)

  if (!bucket || now >= bucket.resetAt) {
    buckets.set(id, { count: 1, resetAt: now + opts.windowMs })
    return true   // allowed
  }

  if (bucket.count >= opts.max) return false  // blocked

  bucket.count++
  return true  // allowed
}

export function rateLimitResponse() {
  return Response.json(
    { error: 'Too many requests. Please slow down.' },
    { status: 429, headers: { 'Retry-After': '60' } },
  )
}

// Purge stale buckets every 5 minutes to prevent memory leak
if (typeof setInterval !== 'undefined') {
  setInterval(() => {
    const now = Date.now()
    Array.from(buckets.entries()).forEach(([k, v]) => {
      if (now >= v.resetAt) buckets.delete(k)
    })
  }, 5 * 60 * 1000)
}
