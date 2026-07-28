import { useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import type { OracleCard } from '../data/cards'
import { resolveHandGesture, type HandGesture } from '../data/gestures'
import { playFlip, playTap, unlockAudio } from '../audio/sounds'
import { HandMesh } from './HandMesh'
import type { Phase } from './types'

function makeLabelTexture(text: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 96
  const ctx = canvas.getContext('2d')!
  ctx.clearRect(0, 0, 256, 96)
  ctx.fillStyle = 'rgba(10, 12, 18, 0.55)'
  ctx.beginPath()
  // roundRect may be missing in older engines — fallback path
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(16, 16, 224, 64, 16)
  } else {
    ctx.rect(16, 16, 224, 64)
  }
  ctx.fill()
  ctx.fillStyle = '#f2e8d8'
  ctx.font = 'bold 36px Georgia, serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, 128, 50)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

type HandTableProps = {
  deck: OracleCard[]
  phase: Phase
  selectedIndex: number | null
  focusIndex: number
  onFocusIndexChange: (index: number) => void
  onSelect: (card: OracleCard, index: number) => void
  interactive?: boolean
  onReshuffleComplete?: () => void
}

export function HandTable({
  deck,
  phase,
  selectedIndex,
  focusIndex,
  onFocusIndexChange,
  onSelect,
  interactive = true,
  onReshuffleComplete,
}: HandTableProps) {
  const group = useRef<THREE.Group>(null)
  const phaseRef = useRef(phase)
  const reshuffleArmed = useRef(false)
  const onReshuffleCompleteRef = useRef(onReshuffleComplete)
  onReshuffleCompleteRef.current = onReshuffleComplete
  phaseRef.current = phase

  const items = deck.slice(0, 5)
  const revealing = phase === 'reveal' || phase === 'reshuffle'
  const activeIndex = revealing
    ? (selectedIndex ?? focusIndex)
    : Math.max(0, Math.min(items.length - 1, focusIndex))
  const activeCard = items[activeIndex] ?? items[0]
  const gesture = (activeCard ? resolveHandGesture(activeCard) : null) ?? 'paper'
  // Browse hint under the hand while choosing; reveal name is a DOM banner.
  const labelText =
    phase === 'fan'
      ? items.length > 1
        ? `${activeCard?.name ?? ''}  ·  ← →`
        : (activeCard?.name ?? '')
      : ''
  const labelMap = useMemo(
    () => (labelText ? makeLabelTexture(labelText) : null),
    [labelText],
  )

  useEffect(() => {
    return () => labelMap?.dispose()
  }, [labelMap])

  useEffect(() => {
    if (phase === 'reveal') {
      playFlip()
      reshuffleArmed.current = false
    }
  }, [phase])

  useEffect(() => {
    if (phase !== 'reshuffle') {
      reshuffleArmed.current = false
      return
    }
    if (reshuffleArmed.current) return
    reshuffleArmed.current = true
    const id = window.setTimeout(() => {
      if (phaseRef.current === 'reshuffle') {
        onReshuffleCompleteRef.current?.()
      }
    }, 700)
    return () => window.clearTimeout(id)
  }, [phase])

  // Carousel slot lean: left / center / right options aim differently.
  const slotTilt =
    items.length <= 1
      ? 0
      : ((activeIndex / Math.max(1, items.length - 1)) * 2 - 1) * -0.4

  useFrame((_, dt) => {
    const g = group.current
    if (!g) return
    const targetY = revealing ? 0.55 : 0.28
    const targetScale = revealing ? 1.35 : 1
    const k = 1 - Math.exp(-6 * dt)
    g.position.y = THREE.MathUtils.lerp(g.position.y, targetY, k)
    const s = THREE.MathUtils.lerp(g.scale.x, targetScale, k)
    g.scale.setScalar(s)
  })

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    if (!interactive || phase !== 'fan' || !activeCard) return
    e.stopPropagation()
    unlockAudio()
    playTap()
    onSelect(activeCard, activeIndex)
  }

  // Keep focusIndex in range if the deck shrinks.
  useEffect(() => {
    if (items.length === 0) return
    if (focusIndex < 0 || focusIndex >= items.length) {
      onFocusIndexChange(Math.max(0, Math.min(items.length - 1, focusIndex)))
    }
  }, [focusIndex, items.length, onFocusIndexChange])

  if (!activeCard) return null

  return (
    <group position={[0, 0.15, 0]}>
      <group ref={group} position={[0, 0.28, 0]} onClick={onClick}>
        <HandMesh
          gesture={gesture as HandGesture}
          poseAmount={phase === 'reveal' ? 1 : 0}
          slotTilt={slotTilt}
          highlighted={phase === 'fan' || revealing}
          breathe={phase === 'fan'}
          scale={1}
        />
        {labelMap ? (
          <mesh position={[0, -0.7, 0.2]}>
            <planeGeometry args={[1.35, 0.4]} />
            <meshBasicMaterial map={labelMap} transparent depthWrite={false} />
          </mesh>
        ) : null}
      </group>
      {/* Soft contact shade — lifted so it never z-fights the night ground. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.12, 0]} renderOrder={-1}>
        <circleGeometry args={[2.4, 48]} />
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
