import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import type { HandGesture } from '../data/gestures'

type JointPose = { x: number; y: number; z: number }

type FingerPose = {
  /** Base joint at knuckle */
  base: JointPose
  mid: JointPose
  tip: JointPose
}

type HandPose = {
  palm: JointPose
  thumb: FingerPose
  index: FingerPose
  middle: FingerPose
  ring: FingerPose
  pinky: FingerPose
}

const REST: HandPose = {
  palm: { x: 0, y: 0, z: 0 },
  thumb: {
    base: { x: 0.2, y: 0.6, z: 0.5 },
    mid: { x: 0.15, y: 0, z: 0 },
    tip: { x: 0.1, y: 0, z: 0 },
  },
  index: {
    base: { x: 0.1, y: 0, z: 0 },
    mid: { x: 0.1, y: 0, z: 0 },
    tip: { x: 0.05, y: 0, z: 0 },
  },
  middle: {
    base: { x: 0.1, y: 0, z: 0 },
    mid: { x: 0.1, y: 0, z: 0 },
    tip: { x: 0.05, y: 0, z: 0 },
  },
  ring: {
    base: { x: 0.12, y: 0, z: 0 },
    mid: { x: 0.12, y: 0, z: 0 },
    tip: { x: 0.08, y: 0, z: 0 },
  },
  pinky: {
    base: { x: 0.15, y: 0, z: 0 },
    mid: { x: 0.15, y: 0, z: 0 },
    tip: { x: 0.1, y: 0, z: 0 },
  },
}

function curl(amount: number): FingerPose {
  return {
    base: { x: amount, y: 0, z: 0 },
    mid: { x: amount * 1.1, y: 0, z: 0 },
    tip: { x: amount * 0.9, y: 0, z: 0 },
  }
}

function extend(): FingerPose {
  return {
    base: { x: -0.05, y: 0, z: 0 },
    mid: { x: 0, y: 0, z: 0 },
    tip: { x: 0, y: 0, z: 0 },
  }
}

/**
 * Whole-hand presentation (arm aim) — kept separate from finger curls so each
 * throw reads at a different angle instead of the same vertical stick.
 */
const PRESENTATION: Record<HandGesture, JointPose> = {
  // Fist punched slightly toward camera, rolled in
  rock: { x: 0.85, y: -0.35, z: 0.45 },
  // Open palm facing the viewer, soft yaw
  paper: { x: 0.2, y: 0.4, z: -0.25 },
  // Mild yaw so the V still faces the camera
  scissors: { x: 0.35, y: -0.4, z: 0.12 },
  thumbsUp: { x: 0.25, y: 0.2, z: -0.15 },
  thumbsDown: { x: 0.25, y: -0.15, z: 0.2 },
  soSo: { x: 0.15, y: 0.55, z: -0.35 },
}

const REST_PRESENTATION: JointPose = { x: 0.2, y: 0.05, z: 0 }

const POSES: Record<HandGesture, HandPose> = {
  paper: {
    palm: { x: 0, y: 0, z: 0 },
    thumb: {
      base: { x: 0.1, y: 0.4, z: 0.35 },
      mid: { x: 0.05, y: 0, z: 0 },
      tip: { x: 0, y: 0, z: 0 },
    },
    index: extend(),
    middle: extend(),
    ring: extend(),
    pinky: extend(),
  },
  rock: {
    palm: { x: 0.1, y: 0, z: 0.08 },
    thumb: {
      base: { x: 0.5, y: 0.8, z: 0.3 },
      mid: { x: 0.7, y: 0, z: 0 },
      tip: { x: 0.5, y: 0, z: 0 },
    },
    index: curl(1.35),
    middle: curl(1.4),
    ring: curl(1.35),
    pinky: curl(1.3),
  },
  scissors: {
    palm: { x: 0, y: 0, z: 0 },
    thumb: {
      base: { x: 0.55, y: 0.75, z: 0.25 },
      mid: { x: 0.85, y: 0, z: 0 },
      tip: { x: 0.55, y: 0, z: 0 },
    },
    // Modest V — open enough to read, not a wide fork.
    index: {
      base: { x: -0.1, y: 0, z: 0.14 },
      mid: { x: -0.03, y: 0, z: 0.03 },
      tip: { x: 0, y: 0, z: 0 },
    },
    middle: {
      base: { x: -0.1, y: 0, z: -0.14 },
      mid: { x: -0.03, y: 0, z: -0.03 },
      tip: { x: 0, y: 0, z: 0 },
    },
    ring: curl(1.35),
    pinky: curl(1.3),
  },
  thumbsUp: {
    palm: { x: 0, y: 0, z: -1.2 },
    thumb: {
      base: { x: -0.2, y: 0.2, z: 0.1 },
      mid: { x: -0.05, y: 0, z: 0 },
      tip: { x: 0, y: 0, z: 0 },
    },
    index: curl(1.35),
    middle: curl(1.4),
    ring: curl(1.35),
    pinky: curl(1.3),
  },
  thumbsDown: {
    palm: { x: 0, y: 0, z: 1.2 },
    thumb: {
      base: { x: -0.2, y: 0.2, z: 0.1 },
      mid: { x: -0.05, y: 0, z: 0 },
      tip: { x: 0, y: 0, z: 0 },
    },
    index: curl(1.35),
    middle: curl(1.4),
    ring: curl(1.35),
    pinky: curl(1.3),
  },
  soSo: {
    palm: { x: 0, y: 0, z: -0.4 },
    thumb: {
      base: { x: 0.15, y: 0.35, z: 0.25 },
      mid: { x: 0.1, y: 0, z: 0 },
      tip: { x: 0.05, y: 0, z: 0 },
    },
    index: {
      base: { x: 0.05, y: 0, z: 0 },
      mid: { x: 0.2, y: 0, z: 0 },
      tip: { x: 0.15, y: 0, z: 0 },
    },
    middle: {
      base: { x: 0.05, y: 0, z: 0 },
      mid: { x: 0.2, y: 0, z: 0 },
      tip: { x: 0.15, y: 0, z: 0 },
    },
    ring: {
      base: { x: 0.08, y: 0, z: 0 },
      mid: { x: 0.25, y: 0, z: 0 },
      tip: { x: 0.18, y: 0, z: 0 },
    },
    pinky: {
      base: { x: 0.1, y: 0, z: 0 },
      mid: { x: 0.28, y: 0, z: 0 },
      tip: { x: 0.2, y: 0, z: 0 },
    },
  },
}

function lerpPose(a: JointPose, b: JointPose, t: number): JointPose {
  return {
    x: THREE.MathUtils.lerp(a.x, b.x, t),
    y: THREE.MathUtils.lerp(a.y, b.y, t),
    z: THREE.MathUtils.lerp(a.z, b.z, t),
  }
}

function lerpFinger(a: FingerPose, b: FingerPose, t: number): FingerPose {
  return {
    base: lerpPose(a.base, b.base, t),
    mid: lerpPose(a.mid, b.mid, t),
    tip: lerpPose(a.tip, b.tip, t),
  }
}

function dampJoint(group: THREE.Group | null, pose: JointPose, k: number) {
  if (!group) return
  group.rotation.x = THREE.MathUtils.lerp(group.rotation.x, pose.x, k)
  group.rotation.y = THREE.MathUtils.lerp(group.rotation.y, pose.y, k)
  group.rotation.z = THREE.MathUtils.lerp(group.rotation.z, pose.z, k)
}

/**
 * Overlapping capsules only — no knuckle spheres (those read as a bead chain
 * under the night lighting). Lengths deliberately overlap joint spacing.
 */
function Finger({
  pose,
  length = 0.22,
  radius = 0.05,
  material,
}: {
  pose: FingerPose
  length?: number
  radius?: number
  material: THREE.Material
}) {
  const baseRef = useRef<THREE.Group>(null)
  const midRef = useRef<THREE.Group>(null)
  const tipRef = useRef<THREE.Group>(null)
  const poseRef = useRef(pose)
  poseRef.current = pose

  const prox = length * 0.38
  const midLen = length * 0.34
  const tipLen = length * 0.32

  useFrame((_, dt) => {
    const k = 1 - Math.exp(-12 * dt)
    const p = poseRef.current
    dampJoint(baseRef.current, p.base, k)
    dampJoint(midRef.current, p.mid, k)
    dampJoint(tipRef.current, p.tip, k)
  })

  return (
    <group ref={baseRef}>
      <mesh position={[0, prox * 0.48, 0]} material={material} castShadow>
        <capsuleGeometry args={[radius, prox * 0.85, 8, 16]} />
      </mesh>
      <group ref={midRef} position={[0, prox * 0.88, 0]}>
        <mesh position={[0, midLen * 0.42, 0]} material={material} castShadow>
          <capsuleGeometry args={[radius * 0.93, midLen * 0.8, 8, 16]} />
        </mesh>
        <group ref={tipRef} position={[0, midLen * 0.82, 0]}>
          <mesh position={[0, tipLen * 0.4, 0]} material={material} castShadow>
            <capsuleGeometry args={[radius * 0.84, tipLen * 0.7, 8, 16]} />
          </mesh>
        </group>
      </group>
    </group>
  )
}

type HandMeshProps = {
  gesture: HandGesture
  /** 0 = rest, 1 = full gesture pose */
  poseAmount?: number
  /**
   * Extra yaw (radians) for carousel slot variance — e.g. left/center/right
   * options lean differently even before the throw.
   */
  slotTilt?: number
  highlighted?: boolean
  breathe?: boolean
  scale?: number
}

export function HandMesh({
  gesture,
  poseAmount = 1,
  slotTilt = 0,
  highlighted = false,
  breathe = true,
  scale = 1,
}: HandMeshProps) {
  const root = useRef<THREE.Group>(null)
  const presentRef = useRef<THREE.Group>(null)

  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: highlighted ? '#f0c8a8' : '#e2b492',
        roughness: 0.62,
        metalness: 0.04,
        // Night scene is very dark — a little warmth keeps the hand readable.
        emissive: new THREE.Color(highlighted ? '#6a4030' : '#4a2e22'),
        emissiveIntensity: 0.35,
      }),
    [highlighted],
  )

  useEffect(() => {
    return () => material.dispose()
  }, [material])

  const t = Math.max(0, Math.min(1, poseAmount))
  const target = POSES[gesture] ?? REST
  const presentTarget = PRESENTATION[gesture] ?? REST_PRESENTATION
  const palm = lerpPose(REST.palm, target.palm, t)
  const presentation = lerpPose(REST_PRESENTATION, presentTarget, t)
  const thumb = lerpFinger(REST.thumb, target.thumb, t)
  const index = lerpFinger(REST.index, target.index, t)
  const middle = lerpFinger(REST.middle, target.middle, t)
  const ring = lerpFinger(REST.ring, target.ring, t)
  const pinky = lerpFinger(REST.pinky, target.pinky, t)
  // Only widen index/middle roots while scissors is posed — otherwise rest
  // keeps the splayed mount and looks broken after a throw.
  const scissorsSpread = gesture === 'scissors' ? t : 0
  const indexRootX = THREE.MathUtils.lerp(-0.115, -0.122, scissorsSpread)
  const middleRootX = THREE.MathUtils.lerp(-0.015, -0.005, scissorsSpread)
  const palmRef = useRef(palm)
  const presentationRef = useRef(presentation)
  const slotTiltRef = useRef(slotTilt)
  palmRef.current = palm
  presentationRef.current = presentation
  slotTiltRef.current = slotTilt

  useFrame(({ clock }, dt) => {
    const k = 1 - Math.exp(-10 * dt)
    dampJoint(root.current, palmRef.current, k)
    const p = presentRef.current
    if (p) {
      const aim = presentationRef.current
      p.rotation.x = THREE.MathUtils.lerp(p.rotation.x, aim.x, k)
      p.rotation.y = THREE.MathUtils.lerp(
        p.rotation.y,
        aim.y + slotTiltRef.current,
        k,
      )
      p.rotation.z = THREE.MathUtils.lerp(p.rotation.z, aim.z, k)
    }
    if (!root.current) return
    if (breathe) {
      const s = 1 + Math.sin(clock.elapsedTime * 2.2) * 0.015
      root.current.scale.setScalar(scale * s)
    } else {
      root.current.scale.setScalar(scale)
    }
  })

  return (
    <group ref={root} scale={scale}>
      {/* Soft key so the hand isn’t charcoal against the night plate */}
      <pointLight
        position={[0.2, 0.9, 0.9]}
        intensity={1.1}
        distance={3.5}
        decay={2}
        color="#ffe0c0"
      />
      <pointLight
        position={[-0.6, 0.35, 0.5]}
        intensity={0.35}
        distance={2.5}
        decay={2}
        color="#c8d0e8"
      />

      <group ref={presentRef}>
        {/* Lifted so the forearm clears the floor plane */}
        <group position={[0, 0.22, 0]}>
          <group position={[0, 0.1, 0]}>
            <RoundedBox
              args={[0.36, 0.32, 0.135]}
              radius={0.052}
              smoothness={6}
              castShadow
              material={material}
            />
          </group>

          <group position={[0, -0.12, 0]}>
            <mesh position={[0, 0.02, 0]} scale={[1.05, 0.7, 0.9]} material={material} castShadow>
              <sphereGeometry args={[0.1, 16, 14]} />
            </mesh>
            <mesh position={[0, -0.14, 0]} material={material} castShadow>
              <capsuleGeometry args={[0.085, 0.16, 8, 16]} />
            </mesh>
            <mesh position={[0, -0.34, 0]} scale={[0.92, 1, 0.92]} material={material} castShadow>
              <capsuleGeometry args={[0.095, 0.26, 8, 16]} />
            </mesh>
          </group>

          <group position={[-0.17, 0.02, 0.03]} rotation={[0.12, 0.08, 0.95]}>
            <Finger pose={thumb} length={0.22} radius={0.05} material={material} />
          </group>

          <group position={[indexRootX, 0.25, 0.01]}>
            <Finger pose={index} length={0.32} radius={0.045} material={material} />
          </group>
          <group position={[middleRootX, 0.27, 0.01]}>
            <Finger pose={middle} length={0.35} radius={0.047} material={material} />
          </group>
          <group position={[0.085, 0.25, 0.01]}>
            <Finger pose={ring} length={0.31} radius={0.044} material={material} />
          </group>
          <group position={[0.17, 0.21, 0.01]}>
            <Finger pose={pinky} length={0.26} radius={0.039} material={material} />
          </group>
        </group>
      </group>
    </group>
  )
}
