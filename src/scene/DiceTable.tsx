import { useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import type { DiceConfig } from '../data/loadDeck'
import { playFlip, playTap } from '../audio/sounds'
import type { Phase } from './types'

const ROLL_DURATION = 1.25
const STAGGER = 0.12
const DIE_SIZE = 0.72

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

function finishCanvasTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.generateMipmaps = false
  tex.minFilter = THREE.LinearFilter
  tex.magFilter = THREE.LinearFilter
  tex.needsUpdate = true
  return tex
}

/** Frosted glass face with a unique geometric glyph — no numeric answer. */
function makeSideTexture(seedKey: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')!
  const rng = mulberry32(hashString(seedKey))

  const g = ctx.createRadialGradient(110, 90, 10, 128, 128, 170)
  g.addColorStop(0, 'rgba(255, 236, 200, 0.55)')
  g.addColorStop(0.45, 'rgba(196, 140, 72, 0.28)')
  g.addColorStop(1, 'rgba(42, 28, 18, 0.55)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 256, 256)

  ctx.strokeStyle = 'rgba(242, 214, 160, 0.55)'
  ctx.lineWidth = 3
  ctx.strokeRect(14, 14, 228, 228)
  ctx.lineWidth = 1.25
  ctx.strokeRect(28, 28, 200, 200)

  ctx.save()
  ctx.translate(128, 128)
  const spokes = 5 + Math.floor(rng() * 4)
  ctx.strokeStyle = `rgba(255, 220, 160, ${0.35 + rng() * 0.35})`
  ctx.lineWidth = 2
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2 + rng() * 0.25
    const len = 38 + rng() * 52
    ctx.beginPath()
    ctx.moveTo(Math.cos(a) * 12, Math.sin(a) * 12)
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len)
    ctx.stroke()
  }
  const rings = 2 + Math.floor(rng() * 2)
  for (let r = 0; r < rings; r++) {
    ctx.beginPath()
    ctx.arc(0, 0, 24 + r * 18 + rng() * 6, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.fillStyle = 'rgba(255, 210, 140, 0.55)'
  ctx.beginPath()
  ctx.moveTo(0, -16)
  ctx.lineTo(12, 0)
  ctx.lineTo(0, 16)
  ctx.lineTo(-12, 0)
  ctx.closePath()
  ctx.fill()
  ctx.restore()

  // Soft sparkle
  for (let i = 0; i < 28; i++) {
    ctx.fillStyle = `rgba(255, 240, 210, ${0.08 + rng() * 0.18})`
    ctx.beginPath()
    ctx.arc(rng() * 256, rng() * 256, 1 + rng() * 1.8, 0, Math.PI * 2)
    ctx.fill()
  }

  return finishCanvasTexture(canvas)
}

/** Answer face — large readable value on luminous glass. */
function makeTopTexture(value: number | null, sides: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')!

  const g = ctx.createRadialGradient(128, 110, 8, 128, 128, 160)
  g.addColorStop(0, 'rgba(255, 248, 230, 0.92)')
  g.addColorStop(0.5, 'rgba(232, 196, 140, 0.55)')
  g.addColorStop(1, 'rgba(90, 55, 28, 0.5)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 256, 256)

  ctx.strokeStyle = 'rgba(255, 220, 160, 0.75)'
  ctx.lineWidth = 4
  ctx.strokeRect(16, 16, 224, 224)
  ctx.lineWidth = 1.5
  ctx.strokeRect(30, 30, 196, 196)

  if (value == null) {
    ctx.fillStyle = 'rgba(42, 28, 18, 0.45)'
    ctx.font = '600 72px Georgia, serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('?', 128, 132)
  } else if (sides === 6 && value >= 1 && value <= 6) {
    ctx.fillStyle = '#1a120c'
    const pip = (x: number, y: number) => {
      ctx.beginPath()
      ctx.arc(x, y, 16, 0, Math.PI * 2)
      ctx.fill()
    }
    const c = 128
    const o = 52
    const layouts: Record<number, Array<[number, number]>> = {
      1: [[c, c]],
      2: [
        [c - o, c - o],
        [c + o, c + o],
      ],
      3: [
        [c - o, c - o],
        [c, c],
        [c + o, c + o],
      ],
      4: [
        [c - o, c - o],
        [c + o, c - o],
        [c - o, c + o],
        [c + o, c + o],
      ],
      5: [
        [c - o, c - o],
        [c + o, c - o],
        [c, c],
        [c - o, c + o],
        [c + o, c + o],
      ],
      6: [
        [c - o, c - o],
        [c + o, c - o],
        [c - o, c],
        [c + o, c],
        [c - o, c + o],
        [c + o, c + o],
      ],
    }
    for (const [x, y] of layouts[value] ?? [[c, c]]) pip(x, y)
  } else {
    ctx.fillStyle = '#1a120c'
    const text = String(value)
    const size = text.length >= 3 ? 78 : text.length === 2 ? 96 : 118
    ctx.font = `700 ${size}px Georgia, serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, 128, 136)
  }

  return finishCanvasTexture(canvas)
}

function makeDieMaterials(
  index: number,
  value: number | null,
  sides: number,
): THREE.MeshPhysicalMaterial[] {
  const sideTex = makeSideTexture(`die-${index}-side`)
  const bottomTex = makeSideTexture(`die-${index}-bottom`)
  // Separate canvases so each face can dispose independently.
  const topTex = makeTopTexture(value, sides)
  const frontTex = makeTopTexture(value, sides)

  const glass = (map: THREE.Texture, opts?: { answer?: boolean }) =>
    new THREE.MeshPhysicalMaterial({
      map,
      color: opts?.answer ? '#fff6e8' : '#e8c48a',
      roughness: opts?.answer ? 0.22 : 0.18,
      metalness: 0.12,
      transmission: 0.55,
      thickness: 0.65,
      ior: 1.45,
      transparent: true,
      opacity: 0.92,
      attenuationColor: new THREE.Color('#c4893c'),
      attenuationDistance: 1.2,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
      emissive: opts?.answer
        ? new THREE.Color('#6a4018')
        : new THREE.Color('#3a2410'),
      emissiveIntensity: opts?.answer ? 0.18 : 0.08,
      envMapIntensity: 1.1,
    })

  // BoxGeometry: +x, -x, +y, -y, +z, -z
  // Value on top (+Y) and camera-facing front (+Z) so it reads from table view.
  return [
    glass(sideTex),
    glass(sideTex),
    glass(topTex, { answer: true }),
    glass(bottomTex),
    glass(frontTex, { answer: true }),
    glass(sideTex),
  ]
}

function DieMesh({
  index,
  sides,
  value,
  phase,
  rollKey,
}: {
  index: number
  sides: number
  value: number | null
  phase: Phase
  rollKey: number
}) {
  const meshRef = useRef<THREE.Mesh>(null)
  const endQuat = useRef(new THREE.Quaternion())
  const tumble = useRef(new THREE.Vector3())
  const tRef = useRef(1)
  const phaseRef = useRef(phase)
  phaseRef.current = phase

  // Hide the answer while tumbling so the result isn't readable mid-roll.
  const displayValue = phase === 'result' ? value : null

  const materials = useMemo(() => {
    void rollKey
    return makeDieMaterials(index, displayValue, sides)
  }, [index, displayValue, sides, rollKey])

  useEffect(() => {
    return () => {
      const seen = new Set<THREE.Texture>()
      for (const m of materials) {
        if (m.map && !seen.has(m.map)) {
          seen.add(m.map)
          m.map.dispose()
        }
        m.dispose()
      }
    }
  }, [materials])

  useEffect(() => {
    if (phase !== 'rolling' || value == null) return
    if (index === 0) {
      playTap()
      playFlip()
    }
    tumble.current.set(
      (Math.random() - 0.5) * 18,
      (Math.random() - 0.5) * 22,
      (Math.random() - 0.5) * 18,
    )
    // Always land upright so top (+Y) and front (+Z) answer faces stay readable.
    endQuat.current.setFromEuler(
      new THREE.Euler(0, (Math.random() - 0.5) * 0.35, 0),
    )
    tRef.current = -index * STAGGER
  }, [phase, rollKey, value, sides, index])

  useFrame((_, dt) => {
    const mesh = meshRef.current
    if (!mesh) return

    if (phaseRef.current === 'rolling') {
      tRef.current += dt
      const t = Math.max(0, Math.min(1, tRef.current / ROLL_DURATION))
      mesh.rotation.x += tumble.current.x * (1 - t) * dt
      mesh.rotation.y += tumble.current.y * (1 - t) * dt
      mesh.rotation.z += tumble.current.z * (1 - t) * dt
      if (t > 0.55) {
        const blend = (t - 0.55) / 0.45
        const ease = 1 - Math.pow(1 - blend, 3)
        mesh.quaternion.slerp(endQuat.current, ease * 0.4)
      }
      mesh.position.y = Math.sin(t * Math.PI) * 0.55
    } else if (phaseRef.current === 'result' && value != null) {
      mesh.quaternion.slerp(endQuat.current, 1 - Math.exp(-10 * dt))
      mesh.position.y = THREE.MathUtils.lerp(mesh.position.y, 0, 0.2)
    } else {
      mesh.rotation.y += dt * 0.4
      // Tip toward camera so both top and front answer faces stay readable.
      mesh.rotation.x = THREE.MathUtils.lerp(mesh.rotation.x, 0.28, 0.08)
      mesh.rotation.z = THREE.MathUtils.lerp(mesh.rotation.z, 0, 0.08)
      mesh.position.y = Math.sin(performance.now() * 0.002 + index) * 0.05
    }
  })

  return (
    <mesh ref={meshRef} castShadow material={materials} position={[0, 0, 0]}>
      <boxGeometry args={[DIE_SIZE, DIE_SIZE, DIE_SIZE]} />
    </mesh>
  )
}

type DiceTableProps = {
  config: DiceConfig
  values: number[] | null
  phase: Phase
  rollKey: number
  interactive?: boolean
  onRoll?: () => void
}

export function DiceTable({
  config,
  values,
  phase,
  rollKey,
  interactive = true,
  onRoll,
}: DiceTableProps) {
  const n = config.sides.length
  const spacing = n <= 3 ? 1.5 : n === 4 ? 1.25 : n === 5 ? 1.1 : 0.95
  const canRoll = interactive && (phase === 'ready' || phase === 'result')

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    if (!canRoll || !onRoll) return
    e.stopPropagation()
    onRoll()
  }

  return (
    <group position={[0, 0.45, 0]} onClick={onClick}>
      {config.sides.map((sides, i) => (
        <group key={`${i}-${sides}`} position={[(i - (n - 1) / 2) * spacing, 0, 0]}>
          <DieMesh
            index={i}
            sides={sides}
            value={values?.[i] ?? null}
            phase={phase}
            rollKey={rollKey}
          />
        </group>
      ))}
      {/* Soft contact shade — lifted slightly so it never z-fights the night ground. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.42, 0]} renderOrder={-1}>
        <circleGeometry args={[Math.max(1.6, n * 0.55), 48]} />
        <meshBasicMaterial
          color="#000000"
          transparent
          opacity={0.28}
          depthWrite={false}
        />
      </mesh>
    </group>
  )
}
