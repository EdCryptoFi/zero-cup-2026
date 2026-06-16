'use client'

import { useRef, useMemo, ReactNode } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { PerspectiveCamera } from '@react-three/drei'
import * as THREE from 'three'
import FootballPlayer from './FootballPlayer'
import SpritePlayer from './SpritePlayer'
import { Team, Player } from '@/lib/types'
import { FootballFrame, PlayerColors, CANVAS_W, CANVAS_H } from '@/lib/pixel-football'
import { useOptionalTexture, useSpriteSheet, SheetManifest } from '@/lib/use-assets'

export type ScenePhase = 'idle' | 'attackA' | 'attackB' | 'goalA' | 'goalB' | 'end'

interface MatchSceneProps {
  playerA: Player
  playerB: Player
  teamA: Team
  teamB: Team
  frameA: FootballFrame
  frameB: FootballFrame
  ballX: number            // -1 (left goal) .. +1 (right goal)
  phase: ScenePhase
  kind?: string
}

// Pitch dimensions (world units) — wide broadcast field
const HALF_X = 6.4
const HALF_Z = 3.7
const BALL_TRAVEL = 5.6
const GROUND_Y = -1.7
const ASPECT = CANVAS_H / CANVAS_W   // sprite height / width
const AGENT_SCALE = 1.25
const NPC_SCALE = 1.12

function footY(scale: number, aspect = ASPECT) { return GROUND_Y + (scale * aspect) / 2 }

// ── Smoothly-lerping actor group ───────────────────────────────────
function LerpGroup({
  x, z, scale, aspect = ASPECT, speed = 5, children,
}: { x: number; z: number; scale: number; aspect?: number; speed?: number; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null)
  const y = footY(scale, aspect)
  useFrame((_, d) => {
    if (!ref.current) return
    const k = Math.min(1, d * speed)
    ref.current.position.x = THREE.MathUtils.lerp(ref.current.position.x, x, k)
    ref.current.position.z = THREE.MathUtils.lerp(ref.current.position.z, z, k)
  })
  return <group ref={ref} position={[x, y, z]}>{children}</group>
}

// ── Pitch ──────────────────────────────────────────────────────────
function Pitch() {
  // If the user dropped a top-down pitch image at /assets/pitch.png, use it.
  const pitchTex = useOptionalTexture('/assets/pitch.png')
  if (pitchTex) {
    return (
      <group position={[0, GROUND_Y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <mesh><planeGeometry args={[HALF_X * 2 + 1.6, HALF_Z * 2 + 1.2]} /><meshBasicMaterial map={pitchTex} /></mesh>
      </group>
    )
  }
  const gA = '#34971f'; const gB = '#2b8418'; const W = '#ffffffd0'
  const stripes = useMemo(
    () => Array.from({ length: 16 }, (_, i) => ({ x: -7.5 + i, c: i % 2 === 0 ? gA : gB })),
    [],
  )
  const line = (w: number, h: number, x: number, z: number, key?: string) => (
    <mesh key={key} position={[x, z, 0.01]}>
      <planeGeometry args={[w, h]} /><meshBasicMaterial color={W} transparent opacity={0.9} />
    </mesh>
  )
  return (
    <group position={[0, GROUND_Y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <mesh><planeGeometry args={[17, 8.4]} /><meshBasicMaterial color={gA} /></mesh>
      {stripes.map((s, i) => (
        <mesh key={i} position={[s.x, 0, 0.001]}>
          <planeGeometry args={[1, 8.4]} /><meshBasicMaterial color={s.c} />
        </mesh>
      ))}
      {/* perimeter */}
      {line(0.08, HALF_Z * 2, 0, 0, 'center')}
      {line(HALF_X * 2, 0.08, 0, HALF_Z, 'top')}
      {line(HALF_X * 2, 0.08, 0, -HALF_Z, 'bot')}
      {line(0.08, HALF_Z * 2, -HALF_X, 0, 'gl-l')}
      {line(0.08, HALF_Z * 2, HALF_X, 0, 'gl-r')}
      {/* center circle */}
      <mesh position={[0, 0, 0.012]}>
        <ringGeometry args={[1.15, 1.24, 56]} />
        <meshBasicMaterial color={W} transparent opacity={0.9} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0, 0.013]}><circleGeometry args={[0.1, 16]} /><meshBasicMaterial color={W} /></mesh>
      {/* penalty boxes */}
      {[-1, 1].map(s => (
        <group key={s}>
          {line(0.08, 3.4, s * (HALF_X - 1.7), 0, `pb-v-${s}`)}
          {line(1.7, 0.08, s * (HALF_X - 0.85), 1.7, `pb-t-${s}`)}
          {line(1.7, 0.08, s * (HALF_X - 0.85), -1.7, `pb-b-${s}`)}
          {line(0.08, 1.7, s * (HALF_X - 0.7), 0, `gb-v-${s}`)}
          {line(0.7, 0.08, s * (HALF_X - 0.35), 0.85, `gb-t-${s}`)}
          {line(0.7, 0.08, s * (HALF_X - 0.35), -0.85, `gb-b-${s}`)}
        </group>
      ))}
    </group>
  )
}

// ── Goal with net + scoring flash ──────────────────────────────────
function Goal({ x, lit }: { x: number; lit: boolean }) {
  const netRef = useRef<THREE.Mesh>(null)
  useFrame(() => {
    if (!netRef.current) return
    const m = netRef.current.material as THREE.MeshBasicMaterial
    m.opacity = THREE.MathUtils.lerp(m.opacity, lit ? 0.85 : 0.25, 0.15)
  })
  return (
    <group position={[x, GROUND_Y, 0]}>
      <mesh position={[0, 0.65, 0.9]}><boxGeometry args={[0.1, 1.3, 0.1]} /><meshBasicMaterial color="#fff" /></mesh>
      <mesh position={[0, 0.65, -0.9]}><boxGeometry args={[0.1, 1.3, 0.1]} /><meshBasicMaterial color="#fff" /></mesh>
      <mesh position={[0, 1.3, 0]}><boxGeometry args={[0.1, 0.1, 1.9]} /><meshBasicMaterial color="#fff" /></mesh>
      <mesh ref={netRef} position={[x > 0 ? 0.45 : -0.45, 0.65, 0]}>
        <planeGeometry args={[0.9, 1.3]} />
        <meshBasicMaterial color={lit ? '#aaffcf' : '#cfcfcf'} transparent opacity={0.25} side={THREE.DoubleSide} wireframe />
      </mesh>
    </group>
  )
}

// ── Ball ───────────────────────────────────────────────────────────
function Ball({ ballX, kind }: { ballX: number; kind?: string }) {
  const ref = useRef<THREE.Group>(null)
  const tRef = useRef(0)
  useFrame((_, d) => {
    if (!ref.current) return
    tRef.current += d
    const targetX = ballX * BALL_TRAVEL
    const prevX = ref.current.position.x
    ref.current.position.x = THREE.MathUtils.lerp(prevX, targetX, Math.min(1, d * 6))
    const moving = Math.abs(targetX - prevX) > 0.03 || kind === 'shot'
    const hop = kind === 'shot' ? 0.28 : 0.12
    ref.current.position.y = GROUND_Y + 0.18 + Math.abs(Math.sin(tRef.current * (moving ? 12 : 4))) * hop
    ref.current.rotation.z -= d * 12
  })
  return (
    <group ref={ref} position={[ballX * BALL_TRAVEL, GROUND_Y + 0.18, 0.25]}>
      <mesh>
        <sphereGeometry args={[0.16, 12, 12]} />
        <meshBasicMaterial color="#f6f6f6" />
        <lineSegments>
          <edgesGeometry args={[new THREE.SphereGeometry(0.165, 6, 5)]} />
          <lineBasicMaterial color="#222" />
        </lineSegments>
      </mesh>
    </group>
  )
}

// ── Active-player triangle indicator ───────────────────────────────
function Indicator({ x, z, color }: { x: number; z: number; color: string }) {
  const ref = useRef<THREE.Group>(null)
  useFrame((_, d) => {
    if (!ref.current) return
    const k = Math.min(1, d * 6)
    ref.current.position.x = THREE.MathUtils.lerp(ref.current.position.x, x, k)
    ref.current.position.z = THREE.MathUtils.lerp(ref.current.position.z, z, k)
    ref.current.position.y = GROUND_Y + 2.5 + Math.sin(Date.now() * 0.005) * 0.12
  })
  return (
    <group ref={ref} position={[x, GROUND_Y + 2.5, z]}>
      <mesh rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.18, 0.34, 4]} />
        <meshBasicMaterial color={color} />
      </mesh>
    </group>
  )
}

// ── Crowd backdrop ─────────────────────────────────────────────────
function Crowd() {
  return (
    <group>
      {[
        { y: 2.6, z: -4.2, c: '#241405', s: 1.1 },
        { y: 1.7, z: -3.9, c: '#311a10', s: 0.8 },
        { y: 1.0, z: -3.6, c: '#1c0d26', s: 0.6 },
      ].map((r, i) => (
        <mesh key={i} position={[0, r.y, r.z]}>
          <planeGeometry args={[20, r.s]} /><meshBasicMaterial color={r.c} />
        </mesh>
      ))}
    </group>
  )
}

// ── Formation model ────────────────────────────────────────────────
// Returns 5 (x,z) slots per team: [agent, GK, DEF, DEF, MID]
type Slot = [number, number]
function formation(isA: boolean, phase: ScenePhase, ballWX: number): Slot[] {
  const ownGoal = isA ? -HALF_X : HALF_X
  const gk: Slot = [ownGoal * 0.93, 0]
  const attacking = isA ? (phase === 'attackA' || phase === 'goalA') : (phase === 'attackB' || phase === 'goalB')
  const opp = isA ? (phase === 'attackB' || phase === 'goalB') : (phase === 'attackA' || phase === 'goalA')
  const dir = isA ? 1 : -1

  if (attacking) {
    return [
      [ballWX - dir * 0.35, 0.25],                 // agent on the ball
      gk,
      [dir * 0.4, -2.4], [dir * 0.4, 2.4],         // defenders pushed to halfway
      [ballWX - dir * 1.8, -1.0],                  // support midfielder
    ]
  }
  if (opp) {
    // Defending: sit in own half, nearest defender presses the ball
    const pressX = isA
      ? THREE.MathUtils.clamp(ballWX + 0.8, -HALF_X + 1, -1.4)
      : THREE.MathUtils.clamp(ballWX - 0.8, 1.4, HALF_X - 1)
    return [
      [ownGoal * 0.55, 0.3],
      gk,
      [pressX, -1.0], [ownGoal * 0.62, 1.7],
      [ownGoal * 0.45, -0.4],
    ]
  }
  // Idle formation, spread in own half
  return [
    [ownGoal * 0.28, 0.3],
    gk,
    [ownGoal * 0.66, -2.0], [ownGoal * 0.66, 2.0],
    [ownGoal * 0.45, -0.3],
  ]
}

// ── Scene contents ─────────────────────────────────────────────────
function SceneContents(props: MatchSceneProps) {
  const { playerA, playerB, teamA, teamB, frameA, frameB, ballX, phase, kind } = props
  const camRef = useRef<THREE.PerspectiveCamera>(null)
  const shakeRef = useRef(0)

  if (kind === 'shot' || kind === 'goal') shakeRef.current = 0.1

  useFrame((_, d) => {
    if (!camRef.current) return
    shakeRef.current = Math.max(0, shakeRef.current - d * 0.25)
    const sh = shakeRef.current
    camRef.current.position.set(
      (Math.random() - 0.5) * sh,
      9.4 + Math.sin(Date.now() * 0.0004) * 0.06 + (Math.random() - 0.5) * sh,
      11.0,
    )
    camRef.current.lookAt(0, GROUND_Y + 0.2, -0.2)
  })

  const colA: PlayerColors = useMemo(() => ({
    jersey: teamA.primaryColor, shorts: teamA.secondaryColor, socks: teamA.socksColor, boots: teamA.bootColor,
  }), [teamA])
  const colB: PlayerColors = useMemo(() => ({
    jersey: teamB.primaryColor, shorts: teamB.secondaryColor, socks: teamB.socksColor, boots: teamB.bootColor,
  }), [teamB])

  // Optional realistic player sprite sheet (falls back to pixel sprites).
  const sheet = useSpriteSheet()
  const spriteAspect = sheet
    ? (sheet.manifest.aspect ?? (sheet.manifest.frameH && sheet.manifest.frameW ? sheet.manifest.frameH / sheet.manifest.frameW : 1))
    : ASPECT

  function Actor({ colors, teamColor, frame, facingLeft, scale }: {
    colors: PlayerColors; teamColor: string; frame: FootballFrame; facingLeft: boolean; scale: number
  }) {
    if (sheet) {
      return (
        <SpritePlayer
          img={sheet.img} manifest={sheet.manifest as SheetManifest}
          frame={frame} facingLeft={facingLeft}
          scale={scale} color={teamColor}
        />
      )
    }
    return <FootballPlayer colors={colors} position={[0, 0, 0]} frame={frame} facingLeft={facingLeft} scale={scale} />
  }

  const actorScale = (i: number) =>
    sheet
      ? (i === 0 ? 1.5 : 1.35) * (sheet.manifest.scale ?? 1)
      : (i === 0 ? AGENT_SCALE : NPC_SCALE)

  const attackingA = phase === 'attackA' || phase === 'goalA'
  const attackingB = phase === 'attackB' || phase === 'goalB'
  const ballWX = ballX * BALL_TRAVEL

  const slotsA = formation(true, phase, ballWX)
  const slotsB = formation(false, phase, ballWX)

  return (
    <>
      <PerspectiveCamera ref={camRef} makeDefault position={[0, 9.4, 11.0]} fov={38} />
      <ambientLight intensity={1.6} />
      <directionalLight position={[0, 12, 6]} intensity={1.5} />

      <Crowd />
      <Pitch />
      <Goal x={-HALF_X} lit={phase === 'goalB'} />
      <Goal x={HALF_X} lit={phase === 'goalA'} />
      <Ball ballX={ballX} kind={kind} />

      {/* Team A — slot 0 is the agent */}
      {slotsA.map((s, i) => (
        <LerpGroup key={`a${i}`} x={s[0]} z={s[1]} scale={actorScale(i)} aspect={spriteAspect} speed={i === 0 && attackingA ? 6 : 3}>
          <Actor colors={colA} teamColor={teamA.primaryColor} frame={i === 0 ? frameA : 'idle'} facingLeft={false} scale={actorScale(i)} />
        </LerpGroup>
      ))}

      {/* Team B */}
      {slotsB.map((s, i) => (
        <LerpGroup key={`b${i}`} x={s[0]} z={s[1]} scale={actorScale(i)} aspect={spriteAspect} speed={i === 0 && attackingB ? 6 : 3}>
          <Actor colors={colB} teamColor={teamB.primaryColor} frame={i === 0 ? frameB : 'idle'} facingLeft={true} scale={actorScale(i)} />
        </LerpGroup>
      ))}

      {attackingA && <Indicator x={slotsA[0][0]} z={slotsA[0][1]} color={teamA.primaryColor} />}
      {attackingB && <Indicator x={slotsB[0][0]} z={slotsB[0][1]} color={teamB.primaryColor} />}
    </>
  )
}

export default function MatchScene(props: MatchSceneProps) {
  return (
    <Canvas
      gl={{ antialias: true }}
      dpr={[1, 2]}
      style={{ background: 'linear-gradient(#0a0420, #163a1c 60%)', width: '100%', height: '100%' }}
    >
      <SceneContents {...props} />
    </Canvas>
  )
}
