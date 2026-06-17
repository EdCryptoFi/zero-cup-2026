# ⚽ ZERO CUP 2026

**AI-powered World Cup simulation built on 0G Network**

Live demo: **[zero-cup-2026.vercel.app](https://zero-cup-2026.vercel.app)**

---

## What it is

Zero Cup is a pixel-art football simulator where AI agents representing 16 national squads play the 2026 World Cup. Every match is driven by probabilistic stats, live AI commentary generated on **0G Compute**, and replays stored permanently on **0G Storage**.

---

## 0G Integration

| Feature | 0G Service |
|---------|-----------|
| Live match commentary | **0G AI** (`router-api.0g.ai/v1`) — DeepSeek model generates real-time narration per possession |
| Replay storage | **0G Storage** (`indexer-storage-testnet-turbo.0g.ai`) — match results uploaded as JSON, returned as a root hash |
| Replay retrieval | 0G Storage download by root hash, linked to **0G Chain Explorer** |
| Activity feed | **ZeroGFeed** — real-time 0G network events displayed in-game as a live broadcast ticker |
| Wallet | Testnet wallet signs storage transactions via `ethers.Wallet` + 0G RPC |

---

## Features

- **16 national squads** — Brazil, France, Argentina, England, Germany, Spain, Portugal, Netherlands, Italy, USA, Mexico, Japan, South Korea, Morocco, Senegal, Australia
- **5 players per squad** with individual ATK / DEF / PAC / STR / SKL stats
- **AI agent system** — each agent has a unique play style derived from stats
- **Possession-by-possession simulation** with realistic xG probability
- **Live AI commentary** streamed via 0G Compute network
- **Pre-match cinematic** — zoom-in animation with team flags
- **Random events** (15% probability): caramel dog steals ball, extreme rain — match cancelled but coins earned
- **ZC Coins** reward system across match outcomes
- **Online Rooms** — share a link, both spectate the same match live via Convex
- **Tournament bracket** — 16-team knockout, track all the way to the final
- **Replay Viewer** — load any past match from 0G Storage by root hash
- **Full pixel-art rendering** — Canvas 2D, no WebGL, SNES aesthetic

---

## Tech Stack

- **Next.js 14** App Router + TypeScript
- **Canvas 2D** — all rendering (players, pitch, stadium, animations)
- **0G Storage SDK** (`@0gfoundation/0g-storage-ts-sdk`)
- **OpenAI SDK** pointed at 0G AI base URL
- **Convex** — real-time multiplayer room sync
- **Vercel** — deployment

---

## Architecture

```
app/
  page.tsx          — Home / lobby
  match/page.tsx    — Match engine + canvas pitch
  tournament/       — Bracket view
  replay/           — Load replay from 0G
  rooms/            — Online multiplayer rooms
  api/
    match/          — 0G AI commentary generation (rate-limited)
    replay/         — 0G Storage upload/download (rate-limited)

lib/
  match-engine.ts   — Possession simulator, xG model
  pixel-football.ts — Pixel sprite renderer (ISS-style, P=5)
  0g-storage.ts     — Upload/download wrappers
  music.ts          — Chiptune audio engine

components/
  Match/PitchTopDown.tsx   — 2.5D perspective pitch renderer
  IntroOverlay.tsx         — Animated logo intro
  MatchIntroCinematic.tsx  — Pre-match zoom animation
  RandomEventOverlay.tsx   — Dog / rain random event animations
  ZeroGFeed.tsx            — Live 0G activity feed
```

---

## Environment Variables

```env
ZG_AI_API_KEY=            # 0G AI key (required for live commentary)
ZG_AI_BASE_URL=           # default: https://api.0g.ai/v1
ZG_AI_MODEL=              # default: deepseek-ai/DeepSeek-R1-Distill-Qwen-7B
ZG_PRIVATE_KEY=           # testnet wallet key (required for replay storage)
ZG_STORAGE_RPC=           # default: https://evmrpc-testnet.0g.ai
ZG_STORAGE_INDEXER=       # default: https://indexer-storage-testnet-turbo.0g.ai
NEXT_PUBLIC_CONVEX_URL=   # optional — enables online rooms
```

---

## Run locally

```bash
npm install
cp .env.local.example .env.local   # fill in your keys
npm run dev
```

---

Built for the **0G Network Hackathon 2026** · [0g.ai](https://0g.ai)
