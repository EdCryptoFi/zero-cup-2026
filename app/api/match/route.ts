import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'
import { checkRateLimit, rateLimitResponse } from '@/lib/rate-limit'
import { validateCommentaryRequest, ValidationError } from '@/lib/validate'

// 🔒 SEGURANÇA: request body size limit — prevents payload bombing
export const maxDuration = 15
const MAX_BODY_BYTES = 8_000  // 8KB is more than enough for a possession narration

function getClient() {
  if (process.env.ZG_AI_API_KEY) {
    return new OpenAI({
      baseURL: process.env.ZG_AI_BASE_URL ?? 'https://api.0g.ai/v1',
      apiKey: process.env.ZG_AI_API_KEY,
      timeout: 25_000,
    })
  }
  if (process.env.OPENAI_API_KEY) {
    return new OpenAI({ apiKey: process.env.OPENAI_API_KEY, timeout: 25_000 })
  }
  return null
}

const SYSTEM = `You are a passionate FIFA World Cup 2026 commentator.
Narrate each play in exactly 2 sentences. Be electric, dramatic, reference the player's nationality.
Style: "MBAPPÉ — like a freight train through the defense! France lead!"
Never use em-dashes. Always capitalize player names.`

function mockNarrate(attackerName: string, teamCode: string, scored: boolean, lastLabel: string): string {
  if (scored) return `${attackerName.toUpperCase()} finds the back of the net! ${teamCode} fans go absolutely wild!`
  return `${attackerName.toUpperCase()} drives forward but ${lastLabel || 'the shot goes wide'}. What a chance missed!`
}

export async function POST(req: NextRequest) {
  // 🔒 SEGURANÇA [VULN-1]: rate limit by IP — prevents API credit drain (10 req/min)
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'
  if (!checkRateLimit(ip, 'commentary', { windowMs: 60_000, max: 30 })) {
    return rateLimitResponse()
  }

  // 🔒 SEGURANÇA [VULN-2]: body size limit — prevents payload bombing
  const contentLength = Number(req.headers.get('content-length') ?? 0)
  if (contentLength > MAX_BODY_BYTES) {
    return NextResponse.json({ error: 'Payload too large' }, { status: 413 })
  }

  try {
    const raw = await req.json()

    // 🔒 SEGURANÇA [VULN-3]: strict schema validation + prompt injection sanitization
    const { playerA, playerB, possession } = validateCommentaryRequest(raw)

    const attacker = possession.attackerId === playerA.id ? playerA : playerB
    const mockFallback = () => mockNarrate(
      attacker.shortName, attacker.teamCode, possession.scored,
      possession.plays[possession.plays.length - 1]?.label ?? ''
    )

    const client = getClient()
    if (!client) return NextResponse.json({ narrative: mockFallback() })

    // 🔒 SEGURANÇA [VULN-3]: sanitized values from validateCommentaryRequest used — no raw user strings
    const playDesc = possession.plays.map(p => p.label).join('. ').slice(0, 300)
    const result = possession.scored ? 'GOAL SCORED!' : 'No goal.'
    const prompt = `${attacker.shortName} (${attacker.teamCode}): ${playDesc}. ${result} Narrate this.`

    const model = process.env.ZG_AI_MODEL ?? (process.env.ZG_AI_API_KEY
      ? 'deepseek-ai/DeepSeek-R1-Distill-Qwen-7B'
      : 'gpt-4o-mini')

    const res = await client.chat.completions.create({
      model,
      messages: [
        { role: 'system', content: SYSTEM },
        { role: 'user', content: prompt },
      ],
      max_tokens: 500,
      temperature: 0.75,
    })

    let narrative = res.choices[0]?.message?.content?.trim() ?? ''
    // Strip <think>...</think> reasoning blocks (minimax-m3 and other CoT models)
    narrative = narrative.replace(/<think>[\s\S]*?<\/think>/g, '').trim()
    if (!narrative) narrative = mockFallback()
    return NextResponse.json({ narrative })

  } catch (e) {
    if (e instanceof ValidationError) {
      // 🔒 SEGURANÇA [VULN-4]: generic error to client, detail only in server log
      console.warn('[/api/match] validation error:', e.message, { ip })
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
    }
    // AI call failed — graceful fallback, no internal details exposed to client
    console.error('[/api/match] error:', e instanceof Error ? e.message : e)
    return NextResponse.json({ narrative: 'The crowd erupts as the play unfolds!' })
  }
}
