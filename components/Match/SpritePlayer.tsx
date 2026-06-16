'use client'

import { useMemo } from 'react'
import * as THREE from 'three'
import { FootballFrame } from '@/lib/pixel-football'
import { SheetManifest } from '@/lib/use-assets'

interface Props {
  img: HTMLImageElement
  manifest: SheetManifest
  frame: FootballFrame
  facingLeft?: boolean
  scale?: number
  color?: string           // team color, used when manifest.tint = true
}

// Renders one player from a sent sprite sheet as a camera-facing billboard.
// Each instance owns its own texture so frame UVs don't collide.
export default function SpritePlayer({
  img, manifest, frame, facingLeft = false, scale = 1.3, color = '#ffffff',
}: Props) {
  const texture = useMemo(() => {
    const t = new THREE.Texture(img)
    t.colorSpace = THREE.SRGBColorSpace
    t.magFilter = THREE.LinearFilter
    t.minFilter = THREE.LinearMipmapLinearFilter
    t.generateMipmaps = true
    t.needsUpdate = true
    return t
  }, [img])

  const { cols, rows } = manifest
  const idx = manifest.frames[frame] ?? manifest.frames['idle'] ?? 0
  const col = idx % cols
  const row = Math.floor(idx / cols)

  // Map the frame's cell into UV space (flip horizontally for facingLeft).
  texture.repeat.set((facingLeft ? -1 : 1) / cols, 1 / rows)
  texture.offset.set((facingLeft ? col + 1 : col) / cols, 1 - (row + 1) / rows)
  texture.needsUpdate = true

  const aspect = manifest.aspect ?? (manifest.frameH && manifest.frameW ? manifest.frameH / manifest.frameW : 1)

  return (
    <sprite scale={[scale, scale * aspect, 1]}>
      <spriteMaterial
        map={texture}
        transparent
        depthTest={false}
        color={manifest.tint ? color : '#ffffff'}
      />
    </sprite>
  )
}
