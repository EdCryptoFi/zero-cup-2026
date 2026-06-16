import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'
import { MatchPossession, Player } from '@/lib/types'

function getClient() {
  if (process.env.ZG_AI_API_KEY) {
    return new OpenAI({
      baseURL: process.env.ZG_AI_BASE_URL ?? 'https://api.0g.ai/v1',
      apiKey: process.env.ZG_AI_API_KEY,
    })
  }
  if (process.env.OPENAI_API_KEY) {
    return new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  }
  return null
}

const SYSTEM = `You are a passionate FIFA World Cup 2026 commentator.
Narrate each play in exactly 2 sentences. Be electric, dramatic, reference the player's nationality.
Style: "MBAPPÉ — like a freight train through the defense! France lead!"
Never use em-dashes. Always capitalize player names.`

function mockNarrate(possession: MatchPossession, playerA: Player, playerB: Player): string {
  const attacker = possession.attackerId === playerA.id ? playerA : playerB
  const lastPlay = possession.plays[possession.plays.length - 1]
  if (possession.scored) {
    return `${attacker.shortName.toUpperCase()} finds the back of the net! ${attacker.teamCode} fans go absolutely wild!`
  }
  return `${attacker.shortName.toUpperCase()} drives forward but ${lastPlay?.label ?? 'the shot goes wide'}. What a chance missed!`
}

export async function POST(req: NextRequest) {
  try {
    const { possession, playerA, playerB }: {
      possession: MatchPossession
      playerA: Player
      playerB: Player
    } = await req.json()

    const client = getClient()
    if (!client) return NextResponse.json({ narrative: mockNarrate(possession, playerA, playerB) })

    const attacker = possession.attackerId === playerA.id ? playerA : playerB
    const playDesc = possession.plays.map(p => p.label).join('. ')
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
      max_tokens: 100,
      temperature: 0.95,
    })

    const narrative = res.choices[0]?.message?.content?.trim() ?? mockNarrate(possession, playerA, playerB)
    return NextResponse.json({ narrative })
  } catch {
    return NextResponse.json({ narrative: 'The crowd erupts as the play unfolds!' })
  }
}
