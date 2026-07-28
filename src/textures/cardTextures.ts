import * as THREE from 'three'
import type { OracleCard } from '../data/cards'

const isCoarseMobile =
  typeof navigator !== 'undefined' &&
  (/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ||
    (typeof window !== 'undefined' && window.innerWidth < 700))

/** Smaller faces on phones — big win for GPU + canvas memory. */
const FACE_W = isCoarseMobile ? 192 : 256
const FACE_H = isCoarseMobile ? 288 : 384

function hashString(input: string): number {
  let h = 2166136261
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function mulberry32(seed: number) {
  return () => {
    let t = (seed += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function drawOrnateBorder(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  stroke: string,
) {
  ctx.strokeStyle = stroke
  ctx.lineWidth = 4
  ctx.strokeRect(14, 14, w - 28, h - 28)
  ctx.lineWidth = 1.5
  ctx.strokeRect(22, 22, w - 44, h - 44)

  const corners: [number, number][] = [
    [28, 28],
    [w - 28, 28],
    [28, h - 28],
    [w - 28, h - 28],
  ]
  for (const [cx, cy] of corners) {
    ctx.beginPath()
    ctx.arc(cx, cy, 8, 0, Math.PI * 2)
    ctx.stroke()
  }
}

function paintCardBack(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const g = ctx.createLinearGradient(0, 0, w, h)
  g.addColorStop(0, '#3a2c20')
  g.addColorStop(0.5, '#2a2118')
  g.addColorStop(1, '#1f1812')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)

  drawOrnateBorder(ctx, w, h, '#b87333')

  ctx.strokeStyle = 'rgba(184, 115, 51, 0.45)'
  ctx.lineWidth = 1
  for (let i = 0; i < 7; i++) {
    const t = (i + 1) / 8
    ctx.beginPath()
    ctx.ellipse(w / 2, h / 2, 70 * t, 100 * t, 0, 0, Math.PI * 2)
    ctx.stroke()
  }

  ctx.fillStyle = '#b87333'
  ctx.beginPath()
  ctx.moveTo(w / 2, h / 2 - 28)
  ctx.lineTo(w / 2 + 18, h / 2)
  ctx.lineTo(w / 2, h / 2 + 28)
  ctx.lineTo(w / 2 - 18, h / 2)
  ctx.closePath()
  ctx.fill()

  ctx.strokeStyle = 'rgba(212, 196, 168, 0.25)'
  ctx.stroke()
}

export function createCardBackTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = FACE_W
  canvas.height = FACE_H
  paintCardBack(canvas.getContext('2d')!, FACE_W, FACE_H)
  return finishTexture(canvas)
}

let sharedBackTexture: THREE.CanvasTexture | null = null

function isTextureCanvasAlive(texture: THREE.CanvasTexture): boolean {
  const image = texture.image
  return image instanceof HTMLCanvasElement && image.width > 0 && image.height > 0
}

/** One shared back for the whole fan — survives Strict Mode effect re-runs. */
export function getCardBackTexture(): THREE.CanvasTexture {
  if (sharedBackTexture && isTextureCanvasAlive(sharedBackTexture)) {
    return sharedBackTexture
  }
  sharedBackTexture = createCardBackTexture()
  return sharedBackTexture
}

export function clearCardBackTexture(): void {
  if (!sharedBackTexture) return
  disposeFaceTexture(sharedBackTexture)
  sharedBackTexture = null
}

const faceCache = new Map<string, THREE.CanvasTexture>()

function finishTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  // Skip mipmaps — cards are small on screen; mip chains balloon GPU memory.
  texture.generateMipmaps = false
  texture.minFilter = THREE.LinearFilter
  texture.magFilter = THREE.LinearFilter
  texture.anisotropy = 1
  texture.wrapS = THREE.ClampToEdgeWrapping
  texture.wrapT = THREE.ClampToEdgeWrapping
  texture.needsUpdate = true
  return texture
}

function disposeFaceTexture(texture: THREE.CanvasTexture) {
  const image = texture.image
  texture.dispose()
  // Drop the canvas pixel buffer so GC can reclaim CPU memory on mobile.
  if (image instanceof HTMLCanvasElement) {
    image.width = 0
    image.height = 0
  }
}

/** Release every cached face (call after the card scene unmounts / deck switches). */
export function clearCardFaceCache(): void {
  for (const texture of faceCache.values()) {
    disposeFaceTexture(texture)
  }
  faceCache.clear()
  clearCardBackTexture()
}

/** Keep only faces still in the current hand; dispose the rest. */
export function pruneCardFaceCache(keepIds: Iterable<string>): void {
  const keep = new Set(keepIds)
  for (const [id, texture] of faceCache) {
    if (keep.has(id)) continue
    disposeFaceTexture(texture)
    faceCache.delete(id)
  }
}

export function createCardFaceTexture(card: OracleCard): THREE.CanvasTexture {
  const cached = faceCache.get(card.id)
  if (cached) return cached

  const canvas = document.createElement('canvas')
  canvas.width = FACE_W
  canvas.height = FACE_H
  const ctx = canvas.getContext('2d')!
  const rng = mulberry32(hashString(card.faceKey))

  const base = ctx.createLinearGradient(0, 0, 0, FACE_H)
  base.addColorStop(0, '#e8dcc4')
  base.addColorStop(0.45, '#d4c4a8')
  base.addColorStop(1, '#c4b090')
  ctx.fillStyle = base
  ctx.fillRect(0, 0, FACE_W, FACE_H)

  // Soft vignette
  const vig = ctx.createRadialGradient(
    FACE_W / 2,
    FACE_H / 2,
    40,
    FACE_W / 2,
    FACE_H / 2,
    220,
  )
  vig.addColorStop(0, 'rgba(90, 70, 40, 0)')
  vig.addColorStop(1, 'rgba(42, 33, 24, 0.22)')
  ctx.fillStyle = vig
  ctx.fillRect(0, 0, FACE_W, FACE_H)

  drawOrnateBorder(ctx, FACE_W, FACE_H, '#8a6540')

  // Procedural glyph cluster
  ctx.save()
  ctx.translate(FACE_W / 2, FACE_H * 0.42)
  const spokes = 5 + Math.floor(rng() * 5)
  ctx.strokeStyle = `rgba(184, 115, 51, ${0.45 + rng() * 0.35})`
  ctx.lineWidth = 2
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2 + rng() * 0.2
    const len = 36 + rng() * 48
    ctx.beginPath()
    ctx.moveTo(Math.cos(a) * 10, Math.sin(a) * 10)
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len)
    ctx.stroke()
  }

  const rings = 2 + Math.floor(rng() * 3)
  for (let r = 0; r < rings; r++) {
    ctx.beginPath()
    ctx.arc(0, 0, 22 + r * 16 + rng() * 8, 0, Math.PI * 2)
    ctx.stroke()
  }

  ctx.fillStyle = '#6b7a62'
  ctx.beginPath()
  ctx.arc(0, 0, 10 + rng() * 6, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // Speckle grain
  const speckles = isCoarseMobile ? 80 : 180
  for (let i = 0; i < speckles; i++) {
    ctx.fillStyle = `rgba(42, 33, 24, ${0.04 + rng() * 0.08})`
    ctx.fillRect(rng() * FACE_W, rng() * FACE_H, 1.5, 1.5)
  }

  // Title band
  ctx.fillStyle = 'rgba(42, 33, 24, 0.72)'
  ctx.font = isCoarseMobile ? '600 15px Georgia, serif' : '600 18px Georgia, serif'
  ctx.textAlign = 'center'
  const words = card.name.split(' ')
  const line1 = words.slice(0, Math.ceil(words.length / 2)).join(' ')
  const line2 = words.slice(Math.ceil(words.length / 2)).join(' ')
  ctx.fillText(line1, FACE_W / 2, FACE_H * 0.78)
  if (line2) ctx.fillText(line2, FACE_W / 2, FACE_H * 0.78 + 22)

  const texture = finishTexture(canvas)
  faceCache.set(card.id, texture)
  return texture
}

export const CARD_WIDTH = 0.63
export const CARD_HEIGHT = 0.94
export const CARD_DEPTH = 0.02
