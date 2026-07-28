import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import type { OracleCard } from '../data/cards'
import { playFlip, playTap, unlockAudio } from '../audio/sounds'
import type { Phase } from './types'

const BALL_RADIUS = 1.05
const BALL_Y = BALL_RADIUS + 0.02
const MIN_HOLD_REVEAL = 0.28
const AUTO_SHAKE_DURATION = 0.85
const MESSAGE_REVEAL_DURATION = 2.2
const TRIANGLE_PHASE = 0.4
const REST_ROTATION = new THREE.Euler(0, 0, 0)
const BASE_SHAKE_AMP = 0.22
const MAX_SHAKE_AMP = 0.7

const WINDOW_RADIUS = 0.42
/** Polar angle of the window opening (from +Y axis). */
const WINDOW_THETA = Math.asin(WINDOW_RADIUS / BALL_RADIUS)
/** Y of the flat window plane on the sphere. */
const WINDOW_Y = Math.cos(WINDOW_THETA) * BALL_RADIUS
/**
 * Answer die floats *inside* the hollow window cavity (below the glass),
 * so it never intersects the outer shell mesh.
 */
const DIE_Y_HIDDEN = WINDOW_Y - 0.35
const DIE_Y_SHOWN = WINDOW_Y - 0.08
const DIE_HALF_W = 0.28
const DIE_TOP = 0.26
const DIE_BOT = 0.22

type EightBallProps = {
  answers: OracleCard[]
  phase: Phase
  selected: OracleCard | null
  interactive?: boolean
  onShakeSettle: (card: OracleCard) => void
  onDraggingChange?: (dragging: boolean) => void
  autoShakeKey?: number
  autoAnswer?: OracleCard | null
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const next = line ? `${line} ${word}` : word
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line)
      line = word
    } else {
      line = next
    }
  }
  if (line) lines.push(line)
  return lines.slice(0, 4)
}

/** Paint the triangular die face (blue/white) + typewriter answer. */
function paintDieFace(
  ctx: CanvasRenderingContext2D,
  text: string | null,
  visibleChars: number,
) {
  const w = ctx.canvas.width
  const h = ctx.canvas.height
  ctx.clearRect(0, 0, w, h)

  // Full-canvas blue gradient so UVs always show color
  const grad = ctx.createLinearGradient(0, 0, 0, h)
  grad.addColorStop(0, '#d7ecff')
  grad.addColorStop(0.35, '#7eb6f5')
  grad.addColorStop(0.7, '#3a7ed0')
  grad.addColorStop(1, '#1f569f')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, w, h)

  // Lighter facet highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.2)'
  ctx.beginPath()
  ctx.moveTo(w * 0.5, h * 0.08)
  ctx.lineTo(w * 0.88, h * 0.88)
  ctx.lineTo(w * 0.12, h * 0.88)
  ctx.closePath()
  ctx.fill()

  if (!text || visibleChars <= 0) return

  const typed = text.slice(0, Math.floor(visibleChars))
  ctx.fillStyle = '#ffffff'
  ctx.strokeStyle = 'rgba(12, 36, 80, 0.45)'
  ctx.lineWidth = 4
  ctx.font = 'bold 48px Georgia, "Times New Roman", serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  const typedLines = wrapLines(ctx, typed, w * 0.72)
  const startY = h * 0.48 - ((Math.max(typedLines.length, 1) - 1) * 52) / 2
  typedLines.forEach((l, i) => {
    const y = startY + i * 52
    ctx.strokeText(l, w / 2, y)
    ctx.fillText(l, w / 2, y)
  })

  if (visibleChars < text.length) {
    const last = typedLines[typedLines.length - 1] ?? ''
    const lastY = startY + (typedLines.length - 1) * 52
    const lastW = ctx.measureText(last).width
    if (Math.floor(visibleChars * 5) % 2 === 0) {
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(w / 2 + lastW / 2 + 6, lastY - 18, 4, 36)
    }
  }
}

function createDieTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')!
  paintDieFace(ctx, null, 0)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  texture.needsUpdate = true
  return { texture, canvas, ctx }
}

function applyShakePose(
  g: THREE.Group,
  root: THREE.Group | null,
  t: number,
  amp: number,
) {
  g.rotation.x = Math.sin(t * 28) * amp + Math.sin(t * 13) * amp * 0.35
  g.rotation.y = Math.cos(t * 22) * amp * 1.1
  g.rotation.z = Math.sin(t * 19) * amp * 0.45
  if (root) {
    root.position.x = Math.sin(t * 40) * amp * 0.08
    root.position.z = Math.cos(t * 36) * amp * 0.08
  }
}

function clearRootJitter(root: THREE.Group | null) {
  if (!root) return
  root.position.x = 0
  root.position.z = 0
}

export function EightBall({
  answers,
  phase,
  selected,
  interactive = true,
  onShakeSettle,
  onDraggingChange,
  autoShakeKey = 0,
  autoAnswer = null,
}: EightBallProps) {
  const rootRef = useRef<THREE.Group>(null)
  const groupRef = useRef<THREE.Group>(null)
  const dieGroupRef = useRef<THREE.Group>(null)
  const dieMatRef = useRef<THREE.MeshBasicMaterial>(null)
  const holding = useRef(false)
  const pointerId = useRef<number | null>(null)
  const holdOrigin = useRef<{ x: number; y: number } | null>(null)
  const pullPixels = useRef(0)
  const holdTime = useRef(0)
  const settleT = useRef(0)
  const settling = useRef(false)
  const autoShaking = useRef(false)
  const autoShakeT = useRef(0)
  const pendingAuto = useRef<OracleCard | null>(null)
  const messageT = useRef(0)
  const messageActive = useRef(false)
  const answerText = useRef<string | null>(null)
  const lastAutoKey = useRef(0)
  const phaseRef = useRef(phase)
  const interactiveRef = useRef(interactive)
  const onShakeSettleRef = useRef(onShakeSettle)
  const onDraggingChangeRef = useRef(onDraggingChange)
  const answersRef = useRef(answers)
  const gl = useThree((s) => s.gl)

  const dieTex = useRef(createDieTexture())

  const shellGeometry = useMemo(() => {
    // Sphere with a real hole at the north pole for the viewing window.
    // thetaStart > 0 opens the top; thetaLength keeps the rest of the shell.
    return new THREE.SphereGeometry(
      BALL_RADIUS,
      64,
      48,
      0,
      Math.PI * 2,
      WINDOW_THETA,
      Math.PI - WINDOW_THETA,
    )
  }, [])

  const triangleGeometry = useMemo(() => {
    const shape = new THREE.Shape()
    shape.moveTo(0, DIE_TOP)
    shape.lineTo(DIE_HALF_W, -DIE_BOT)
    shape.lineTo(-DIE_HALF_W, -DIE_BOT)
    shape.closePath()
    const geo = new THREE.ShapeGeometry(shape)
    geo.computeBoundingBox()
    const bb = geo.boundingBox!
    const size = new THREE.Vector2().subVectors(bb.max, bb.min)
    const uvAttr = geo.getAttribute('uv')
    const posAttr = geo.getAttribute('position')
    for (let i = 0; i < uvAttr.count; i++) {
      const x = posAttr.getX(i)
      const y = posAttr.getY(i)
      uvAttr.setXY(i, (x - bb.min.x) / size.x, (y - bb.min.y) / size.y)
    }
    uvAttr.needsUpdate = true
    return geo
  }, [])

  phaseRef.current = phase
  interactiveRef.current = interactive
  onShakeSettleRef.current = onShakeSettle
  onDraggingChangeRef.current = onDraggingChange
  answersRef.current = answers

  useEffect(() => {
    const mat = dieMatRef.current
    if (mat) mat.map = dieTex.current.texture
    return () => {
      dieTex.current.texture.dispose()
      triangleGeometry.dispose()
      shellGeometry.dispose()
    }
  }, [triangleGeometry, shellGeometry])

  const beginMessageReveal = (text: string) => {
    answerText.current = text
    messageT.current = 0
    messageActive.current = true
    const { ctx, texture } = dieTex.current
    paintDieFace(ctx, text, 0)
    texture.needsUpdate = true
    if (dieMatRef.current) {
      dieMatRef.current.map = texture
      dieMatRef.current.needsUpdate = true
    }
    if (dieGroupRef.current) {
      dieGroupRef.current.visible = true
    }
  }

  const clearMessage = () => {
    answerText.current = null
    messageActive.current = false
    messageT.current = 0
    const { ctx, texture } = dieTex.current
    paintDieFace(ctx, null, 0)
    texture.needsUpdate = true
    if (dieGroupRef.current) {
      dieGroupRef.current.visible = false
      dieGroupRef.current.scale.setScalar(0.01)
      dieGroupRef.current.position.y = DIE_Y_HIDDEN
    }
  }

  useEffect(() => {
    if (phase === 'idle') {
      settling.current = false
      autoShaking.current = false
      holding.current = false
      settleT.current = 0
      holdTime.current = 0
      pullPixels.current = 0
      clearMessage()
      clearRootJitter(rootRef.current)
      if (groupRef.current) {
        groupRef.current.rotation.copy(REST_ROTATION)
      }
    }
  }, [phase])

  useEffect(() => {
    if (!autoShakeKey || autoShakeKey === lastAutoKey.current) return
    if (!autoAnswer) return
    lastAutoKey.current = autoShakeKey
    pendingAuto.current = autoAnswer
    autoShaking.current = true
    autoShakeT.current = 0
    settling.current = false
    holding.current = false
    clearMessage()
    unlockAudio()
    playTap()
  }, [autoShakeKey, autoAnswer])

  useEffect(() => {
    if (phase === 'reveal' && selected && !autoShaking.current && !settling.current) {
      if (answerText.current !== selected.name) {
        beginMessageReveal(selected.name)
      }
    }
  }, [phase, selected])

  useEffect(() => {
    return () => {
      if (holding.current) {
        holding.current = false
        onDraggingChangeRef.current?.(false)
      }
    }
  }, [])

  const startSettle = (card: OracleCard) => {
    settling.current = true
    settleT.current = 0
    autoShaking.current = false
    holding.current = false
    pendingAuto.current = null
    clearRootJitter(rootRef.current)
    unlockAudio()
    playFlip()
    onShakeSettleRef.current(card)
    beginMessageReveal(card.name)
  }

  const setHolding = (next: boolean) => {
    if (holding.current === next) return
    holding.current = next
    onDraggingChangeRef.current?.(next)
  }

  useFrame((state, dt) => {
    const g = groupRef.current
    if (!g) return
    const clamped = Math.min(dt, 0.05)
    const t = state.clock.elapsedTime

    // Float the 3D die into the window, then type letters onto its face.
    if (messageActive.current && answerText.current && dieGroupRef.current) {
      messageT.current += clamped
      const progress = Math.min(1, messageT.current / MESSAGE_REVEAL_DURATION)
      const tri = Math.min(1, progress / TRIANGLE_PHASE)
      const rise = 1 - Math.pow(1 - tri, 3)
      const letterPhase = Math.max(0, (progress - TRIANGLE_PHASE) / (1 - TRIANGLE_PHASE))
      const letterEase = 1 - Math.pow(1 - letterPhase, 2)
      const chars = letterEase * answerText.current.length

      dieGroupRef.current.visible = true
      // Always above the sphere shell — never dips into the ball (avoids clip shards).
      dieGroupRef.current.position.y =
        DIE_Y_HIDDEN + rise * (DIE_Y_SHOWN - DIE_Y_HIDDEN)
      dieGroupRef.current.scale.setScalar(0.55 + rise * 0.45)
      if (tri >= 1) {
        dieGroupRef.current.position.y =
          DIE_Y_SHOWN + Math.sin(t * 2.2) * 0.01
      }

      const { ctx, texture } = dieTex.current
      paintDieFace(ctx, answerText.current, chars)
      texture.needsUpdate = true
      if (progress >= 1) messageActive.current = false
    } else if (
      !messageActive.current &&
      answerText.current &&
      dieGroupRef.current &&
      phaseRef.current === 'reveal'
    ) {
      dieGroupRef.current.visible = true
      dieGroupRef.current.scale.setScalar(1)
      dieGroupRef.current.position.y = DIE_Y_SHOWN + Math.sin(t * 2.2) * 0.01
    }

    if (autoShaking.current) {
      autoShakeT.current += clamped
      const u = Math.min(1, autoShakeT.current / AUTO_SHAKE_DURATION)
      const amp = (1 - u) * 0.55
      applyShakePose(g, rootRef.current, t, amp)
      if (u >= 1) {
        clearRootJitter(rootRef.current)
        const card = pendingAuto.current
        if (card) startSettle(card)
        else autoShaking.current = false
      }
      return
    }

    if (settling.current) {
      settleT.current += clamped
      const st = Math.min(1, settleT.current / 1.0)
      const ease = 1 - Math.pow(1 - st, 3)
      g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, REST_ROTATION.x, 0.1 + ease * 0.25)
      g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, REST_ROTATION.y, 0.1 + ease * 0.25)
      g.rotation.z = THREE.MathUtils.lerp(g.rotation.z, REST_ROTATION.z, 0.12)
      clearRootJitter(rootRef.current)
      if (st >= 1) settling.current = false
      return
    }

    if (holding.current) {
      holdTime.current += clamped
      const pullNorm = Math.min(1, pullPixels.current / 140)
      const holdBoost = Math.min(1, holdTime.current / 1.2)
      const amp =
        BASE_SHAKE_AMP +
        (MAX_SHAKE_AMP - BASE_SHAKE_AMP) * Math.max(pullNorm, holdBoost * 0.65)
      applyShakePose(g, rootRef.current, t, amp)
      return
    }

    if (phaseRef.current === 'idle') {
      g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, REST_ROTATION.x, 1 - Math.exp(-4 * clamped))
      g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, REST_ROTATION.y, 1 - Math.exp(-4 * clamped))
      g.rotation.z = THREE.MathUtils.lerp(g.rotation.z, REST_ROTATION.z, 1 - Math.exp(-5 * clamped))
      if (rootRef.current) {
        rootRef.current.position.x = THREE.MathUtils.lerp(rootRef.current.position.x, 0, 0.2)
        rootRef.current.position.z = THREE.MathUtils.lerp(rootRef.current.position.z, 0, 0.2)
      }
    }
  })

  const onPointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (!interactiveRef.current) return
    if (phaseRef.current !== 'idle') return
    if (settling.current || autoShaking.current) return
    e.stopPropagation()
    ;(e.nativeEvent as PointerEvent).stopImmediatePropagation?.()
    pointerId.current = e.pointerId
    try {
      gl.domElement.setPointerCapture(e.pointerId)
    } catch {
      /* ignore */
    }
    holdOrigin.current = { x: e.clientX, y: e.clientY }
    pullPixels.current = 0
    holdTime.current = 0
    setHolding(true)
    unlockAudio()
    playTap()
  }

  const onPointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (!holding.current || !holdOrigin.current) return
    if (pointerId.current != null && e.pointerId !== pointerId.current) return
    e.stopPropagation()
    pullPixels.current = Math.hypot(
      e.clientX - holdOrigin.current.x,
      e.clientY - holdOrigin.current.y,
    )
  }

  const finishHold = (e: ThreeEvent<PointerEvent>) => {
    if (!holding.current) return
    if (pointerId.current != null && e.pointerId !== pointerId.current) return
    e.stopPropagation()
    if (pointerId.current != null) {
      try {
        gl.domElement.releasePointerCapture(pointerId.current)
      } catch {
        /* ignore */
      }
    }
    pointerId.current = null
    holdOrigin.current = null
    const heldLongEnough = holdTime.current >= MIN_HOLD_REVEAL
    const pulled = pullPixels.current >= 24
    setHolding(false)

    if ((heldLongEnough || pulled) && answersRef.current.length > 0) {
      const pool = answersRef.current
      const card = pool[Math.floor(Math.random() * pool.length)]!
      startSettle(card)
    } else {
      holdTime.current = 0
      pullPixels.current = 0
    }
  }

  return (
    <group ref={rootRef} position={[0, BALL_Y, 0]}>
      <group
        ref={groupRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={finishHold}
        onPointerCancel={finishHold}
      >
        {/* Outer shell with a cut window opening at the top */}
        <mesh geometry={shellGeometry}>
          <meshStandardMaterial
            color="#0d0d0f"
            roughness={0.28}
            metalness={0.55}
            envMapIntensity={0.85}
            side={THREE.FrontSide}
          />
        </mesh>

        {/* Dark “liquid” interior seen through the window */}
        <mesh scale={0.92}>
          <sphereGeometry
            args={[
              BALL_RADIUS,
              48,
              32,
              0,
              Math.PI * 2,
              WINDOW_THETA * 1.05,
              Math.PI - WINDOW_THETA * 1.05,
            ]}
          />
          <meshBasicMaterial color="#030a18" side={THREE.BackSide} />
        </mesh>

        {/* White rim around the hole edge */}
        <mesh
          position={[0, WINDOW_Y, 0]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <torusGeometry args={[WINDOW_RADIUS, 0.028, 12, 48]} />
          <meshStandardMaterial color="#f2f2f2" roughness={0.45} metalness={0.15} />
        </mesh>

        {/* Glass lens — darker so the cavity reads as murky liquid */}
        <mesh
          position={[0, WINDOW_Y - 0.002, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          renderOrder={2}
        >
          <circleGeometry args={[WINDOW_RADIUS * 0.98, 48]} />
          <meshBasicMaterial
            color="#0c2848"
            transparent
            opacity={0.48}
            depthWrite={false}
            toneMapped={false}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Triangular answer die — inside the cavity, viewed through the hole */}
        <group
          ref={dieGroupRef}
          position={[0, DIE_Y_HIDDEN, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={0.01}
          visible={false}
        >
          <mesh geometry={triangleGeometry} renderOrder={5}>
            <meshBasicMaterial
              ref={dieMatRef}
              color="#ffffff"
              map={dieTex.current.texture}
              toneMapped={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      </group>

      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -BALL_Y + 0.015, 0]}
        renderOrder={-1}
      >
        <circleGeometry args={[0.95, 48]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.35} depthWrite={false} />
      </mesh>
    </group>
  )
}
