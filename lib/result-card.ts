'use client'

import { MatchResult } from './types'

// Renders a shareable PNG result card (1200×630, OG size) on a canvas.
export async function makeResultCard(r: MatchResult): Promise<Blob> {
  const W = 1200, H = 630
  const c = document.createElement('canvas')
  c.width = W; c.height = H
  const ctx = c.getContext('2d')!

  const aWon = r.winnerId === r.playerA.id

  // Background
  const bg = ctx.createLinearGradient(0, 0, 0, H)
  bg.addColorStop(0, '#04060f'); bg.addColorStop(1, '#0a1430')
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H)

  // Grid lines
  ctx.strokeStyle = 'rgba(0,245,255,0.06)'; ctx.lineWidth = 1
  for (let x = 0; x < W; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke() }
  for (let y = 0; y < H; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke() }

  // Header
  ctx.textAlign = 'center'
  ctx.fillStyle = '#00f5ff'
  ctx.font = 'bold 30px monospace'
  ctx.fillText('Z E R O   C U P   2 0 2 6', W / 2, 78)
  ctx.fillStyle = 'rgba(255,255,255,0.4)'
  ctx.font = '18px monospace'
  ctx.fillText('AI FOOTBALL TOURNAMENT · POWERED BY 0G', W / 2, 110)

  // Flags
  ctx.font = '120px serif'
  ctx.fillText(r.teamA.flag, W * 0.2, 320)
  ctx.fillText(r.teamB.flag, W * 0.8, 320)

  // Score
  ctx.fillStyle = '#FFD700'
  ctx.font = 'bold 150px monospace'
  ctx.fillText(`${r.scoreA} - ${r.scoreB}`, W / 2, 320)

  // Player names
  ctx.font = 'bold 34px monospace'
  ctx.fillStyle = aWon ? '#34d0ff' : 'rgba(255,255,255,0.55)'
  ctx.fillText(r.playerA.shortName, W * 0.2, 400)
  ctx.fillStyle = !aWon ? '#c46bff' : 'rgba(255,255,255,0.55)'
  ctx.fillText(r.playerB.shortName, W * 0.8, 400)

  ctx.font = '20px monospace'
  ctx.fillStyle = 'rgba(255,255,255,0.35)'
  ctx.fillText(r.teamA.name, W * 0.2, 432)
  ctx.fillText(r.teamB.name, W * 0.8, 432)

  // Winner banner
  const winName = aWon ? r.playerA.shortName : r.playerB.shortName
  const winColor = aWon ? '#34d0ff' : '#c46bff'
  ctx.fillStyle = winColor
  ctx.font = 'bold 40px monospace'
  ctx.fillText(`🏆  ${winName} WINS`, W / 2, 520)

  // Footer
  ctx.fillStyle = 'rgba(255,255,255,0.25)'
  ctx.font = '18px monospace'
  ctx.fillText('zero-cup-2026.vercel.app', W / 2, 588)

  return new Promise<Blob>((resolve) => {
    c.toBlob(b => resolve(b ?? new Blob()), 'image/png')
  })
}

export async function shareResultCard(r: MatchResult) {
  try {
    const blob = await makeResultCard(r)
    const file = new File([blob], 'zerocup-result.png', { type: 'image/png' })
    const nav = navigator as Navigator & { canShare?: (d: any) => boolean }
    if (nav.canShare && nav.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: 'Zero Cup', text: 'My Zero Cup result ⚽' } as any)
    } else {
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a'); a.href = url; a.download = 'zerocup-result.png'; a.click()
      URL.revokeObjectURL(url)
    }
  } catch { /* user cancelled or unsupported */ }
}
