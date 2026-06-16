'use client'

import { useEffect, useState } from 'react'
import * as THREE from 'three'

// ── Optional image texture ─────────────────────────────────────────
// Loads an image URL into a THREE texture. Returns null (no crash) if the
// file is missing, so callers can fall back to drawn graphics.
export function useOptionalTexture(url: string, pixelated = false): THREE.Texture | null {
  const [tex, setTex] = useState<THREE.Texture | null>(null)
  useEffect(() => {
    let alive = true
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      if (!alive) return
      const t = new THREE.Texture(img)
      t.colorSpace = THREE.SRGBColorSpace
      t.anisotropy = 8
      if (pixelated) { t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter }
      t.needsUpdate = true
      setTex(t)
    }
    img.onerror = () => { if (alive) setTex(null) }
    img.src = url
    return () => { alive = false }
  }, [url, pixelated])
  return tex
}

// ── Player sprite-sheet manifest ───────────────────────────────────
export interface SheetManifest {
  image: string            // e.g. "/assets/players.png"
  cols: number             // frames per row
  rows: number             // rows in the sheet
  aspect?: number          // frame height / width (defaults from frameW/H)
  frameW?: number
  frameH?: number
  scale?: number           // world height multiplier
  tint?: boolean           // multiply team color over the sprite (use a WHITE kit)
  // FootballFrame name -> frame index (row-major, 0-based)
  frames: Record<string, number>
}

export function useSpriteSheet(
  manifestUrl = '/assets/players.json',
): { img: HTMLImageElement; manifest: SheetManifest } | null {
  const [data, setData] = useState<{ img: HTMLImageElement; manifest: SheetManifest } | null>(null)
  useEffect(() => {
    let alive = true
    fetch(manifestUrl)
      .then(r => (r.ok ? r.json() : Promise.reject(new Error('no manifest'))))
      .then((manifest: SheetManifest) => {
        const img = new Image()
        img.crossOrigin = 'anonymous'
        img.onload = () => { if (alive) setData({ img, manifest }) }
        img.onerror = () => { if (alive) setData(null) }
        img.src = manifest.image
      })
      .catch(() => { if (alive) setData(null) })
    return () => { alive = false }
  }, [manifestUrl])
  return data
}
