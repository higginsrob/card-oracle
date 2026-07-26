import * as THREE from 'three'

/** Horizontal half-span — keeps all 24 cards in frame */
const VIEW_HALF_WIDTH = 2.85

/** Gentle depth curve */
const ARC_DEPTH = 0.55

/** Mild fisheye — enough focus lift without hiding the rest of the hand */
const MIN_WEIGHT = 0.85
const PEAK_WEIGHT = 1.85
const FOCUS_SIGMA = 2.4

const posCache = new Float32Array(64)
let cacheFocus = Number.NaN
let cacheCount = -1

export function computeFanOffsets(focus: number, count: number, out: Float32Array) {
  let total = 0
  for (let i = 0; i < count; i++) {
    const d = Math.abs(i - focus)
    const gauss = Math.exp(-(d * d) / (2 * FOCUS_SIGMA * FOCUS_SIGMA))
    const w = MIN_WEIGHT + (PEAK_WEIGHT - MIN_WEIGHT) * gauss
    out[i] = w
    total += w
  }

  let cum = 0
  for (let i = 0; i < count; i++) {
    const w = out[i]!
    const mid = cum + w * 0.5
    out[i] = (mid / total - 0.5) * 2 * VIEW_HALF_WIDTH
    cum += w
  }
}

function offsetsFor(focus: number, count: number): Float32Array {
  if (cacheFocus !== focus || cacheCount !== count) {
    computeFanOffsets(focus, count, posCache)
    cacheFocus = focus
    cacheCount = count
  }
  return posCache
}

export function writeFanPose(
  index: number,
  scroll: number,
  count: number,
  outPos: THREE.Vector3,
  outRot: THREE.Euler,
) {
  const offsets = offsetsFor(scroll, count)
  const x = offsets[index] ?? 0
  const delta = index - scroll
  const dist = Math.abs(delta)

  const t = x / VIEW_HALF_WIDTH
  const z = -t * t * ARC_DEPTH
  // Float the hand above the ground so shadows read cleanly
  const y = 0.62

  const highlight = dist < 0.55
  const expand = Math.exp(-(dist * dist) / (2 * FOCUS_SIGMA * FOCUS_SIGMA))
  const lift = highlight ? 0.22 : 0.02 + expand * 0.12
  const scale = 0.58 + expand * 0.28 + (highlight ? 0.06 : 0)

  const tiltY = -t * 0.22
  const tiltZ = t * 0.05

  outPos.set(x, y + lift, z)
  outRot.set(0.06, Math.PI + tiltY, tiltZ)
  return { dist, highlight, scale }
}
