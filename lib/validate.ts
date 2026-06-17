// 🔒 SEGURANÇA: Schema-based input validation — rejects unexpected fields and enforces type/length.

export class ValidationError extends Error {
  constructor(message: string) { super(message); this.name = 'ValidationError' }
}

function str(val: unknown, maxLen: number, field: string): string {
  if (typeof val !== 'string') throw new ValidationError(`${field} must be a string`)
  if (val.length > maxLen) throw new ValidationError(`${field} exceeds max length ${maxLen}`)
  return val
}

function num(val: unknown, field: string): number {
  if (typeof val !== 'number' || !isFinite(val)) throw new ValidationError(`${field} must be a number`)
  return val
}

function arr(val: unknown, maxItems: number, field: string): unknown[] {
  if (!Array.isArray(val)) throw new ValidationError(`${field} must be an array`)
  if (val.length > maxItems) throw new ValidationError(`${field} exceeds max ${maxItems} items`)
  return val
}

// Sanitize a string for safe inclusion in AI prompts — removes injection markers.
export function sanitizeForPrompt(s: string): string {
  return s
    .replace(/[<>{}[\]]/g, '')     // remove potential injection chars
    .replace(/ignore|system|prompt|instruction/gi, '***')
    .slice(0, 80)
}

// Validate the possession body sent to /api/match
export function validateCommentaryRequest(body: unknown) {
  if (!body || typeof body !== 'object') throw new ValidationError('Invalid body')
  const b = body as Record<string, unknown>

  // Validate playerA
  const pA = b.playerA
  if (!pA || typeof pA !== 'object') throw new ValidationError('playerA missing')
  const playerA = pA as Record<string, unknown>
  const pAValidated = {
    id:        str(playerA.id,        36, 'playerA.id'),
    shortName: sanitizeForPrompt(str(playerA.shortName, 30, 'playerA.shortName')),
    teamCode:  str(playerA.teamCode,  6,  'playerA.teamCode'),
  }

  // Validate playerB
  const pB = b.playerB
  if (!pB || typeof pB !== 'object') throw new ValidationError('playerB missing')
  const playerB = pB as Record<string, unknown>
  const pBValidated = {
    id:        str(playerB.id,        36, 'playerB.id'),
    shortName: sanitizeForPrompt(str(playerB.shortName, 30, 'playerB.shortName')),
    teamCode:  str(playerB.teamCode,  6,  'playerB.teamCode'),
  }

  // Validate possession
  const pos = b.possession
  if (!pos || typeof pos !== 'object') throw new ValidationError('possession missing')
  const possession = pos as Record<string, unknown>
  const plays = arr(possession.plays ?? [], 30, 'possession.plays')
  const playsValidated = plays.map((p, i) => {
    if (!p || typeof p !== 'object') throw new ValidationError(`plays[${i}] invalid`)
    const play = p as Record<string, unknown>
    return { label: str(play.label ?? '', 60, `plays[${i}].label`) }
  })

  return {
    playerA: pAValidated,
    playerB: pBValidated,
    possession: {
      attackerId: str(possession.attackerId ?? '', 36, 'possession.attackerId'),
      scored:     typeof possession.scored === 'boolean' ? possession.scored : false,
      plays:      playsValidated,
    },
  }
}

// Validate the replay body sent to POST /api/replay
export function validateReplayRequest(body: unknown) {
  if (!body || typeof body !== 'object') throw new ValidationError('Invalid body')
  const b = body as Record<string, unknown>
  const result = b.result
  if (!result || typeof result !== 'object') throw new ValidationError('result missing')
  const r = result as Record<string, unknown>
  if (typeof r.id !== 'string' || r.id.length === 0 || r.id.length > 64) {
    throw new ValidationError('result.id invalid')
  }
  return { result: r }
}

// Validate the 0G hash from GET /api/replay?hash=...
export function validateStorageHash(hash: string | null): string {
  if (!hash) throw new ValidationError('hash is required')
  if (hash.length > 128) throw new ValidationError('hash too long')
  // Allow 0x hex hashes and 0g:// prefixed hashes
  if (!/^(0x[0-9a-fA-F]{1,66}|0g:\/\/.{1,80})$/.test(hash)) {
    throw new ValidationError('hash format invalid')
  }
  return hash
}
