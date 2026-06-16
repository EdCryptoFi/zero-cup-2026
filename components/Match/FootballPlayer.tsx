'use client'

import { useRef, useMemo, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { FootballFrame, PlayerColors, CANVAS_W, CANVAS_H, drawFootballPlayer } from '@/lib/pixel-football'

interface FootballPlayerProps {
  colors: PlayerColors
  position: [number, number, number]
  frame: FootballFrame
  facingLeft?: boolean
  scale?: number
}

export default function FootballPlayer({
  colors, position, frame, facingLeft = false, scale = 1,
}: FootballPlayerProps) {
  const spriteRef = useRef<THREE.Sprite>(null)
  const matRef = useRef<THREE.SpriteMaterial | null>(null)

  const texture = useMemo(() => {
    if (typeof window === 'undefined') return null
    const canvas = document.createElement('canvas')
    canvas.width = CANVAS_W
    canvas.height = CANVAS_H
    const ctx = canvas.getContext('2d')!
    drawFootballPlayer(ctx, frame, colors, facingLeft)
    const tex = new THREE.CanvasTexture(canvas)
    tex.magFilter = THREE.NearestFilter
    tex.minFilter = THREE.NearestFilter
    return tex
  }, [colors, frame, facingLeft])

  // Update texture when frame changes
  useEffect(() => {
    if (!texture || typeof window === 'undefined') return
    const canvas = texture.image as HTMLCanvasElement
    const ctx = canvas.getContext('2d')!
    drawFootballPlayer(ctx, frame, colors, facingLeft)
    texture.needsUpdate = true
  }, [frame, colors, facingLeft, texture])

  if (!texture) return null

  const aspect = CANVAS_H / CANVAS_W
  const w = scale
  const h = scale * aspect

  return (
    <sprite ref={spriteRef} position={position} scale={[w, h, 1]}>
      <spriteMaterial
        ref={matRef}
        map={texture}
        transparent
        depthTest={false}
        sizeAttenuation
      />
    </sprite>
  )
}
