import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

type WebcamTvProps = {
  video: HTMLVideoElement
  /** World position of the TV group center (before stand offset). Stand rests on y≈0. */
  position?: [number, number, number]
  /** Euler rotation of the set. */
  rotation?: [number, number, number]
  /** Mirror the video horizontally (selfie). Default true. */
  mirror?: boolean
}

/** 16:9 screen size in world units */
const SCREEN_W = 6.4
const SCREEN_H = SCREEN_W * (9 / 16)

/** Very narrow black-metal bezel around the panel */
const BEVEL = 0.055
const BODY_DEPTH = 0.09
const SCREEN_RECESS = 0.014

const METAL = '#0c0c0e'
const METAL_EDGE = '#1c1c20'

export const FRONT_TV_Z = -5.2
export const OPPOSITE_TV_Z = 4.8

/**
 * Flat-screen TV: narrow black-metal bevel + chassis,
 * live VideoTexture on the panel.
 */
export function WebcamTv({
  video,
  position = [0, 0, FRONT_TV_Z],
  rotation = [0.015, 0, 0],
  mirror = true,
}: WebcamTvProps) {
  const texture = useMemo(() => {
    const t = new THREE.VideoTexture(video)
    t.colorSpace = THREE.SRGBColorSpace
    t.minFilter = THREE.LinearFilter
    t.magFilter = THREE.LinearFilter
    t.generateMipmaps = false
    if (mirror) {
      t.wrapS = THREE.RepeatWrapping
      t.repeat.x = -1
      t.offset.x = 1
    }
    return t
  }, [video, mirror])

  useEffect(() => {
    return () => {
      texture.dispose()
    }
  }, [texture])

  useFrame(() => {
    if (video.readyState >= video.HAVE_CURRENT_DATA) {
      texture.needsUpdate = true
    }
  })

  const outerW = SCREEN_W + BEVEL * 2
  const outerH = SCREEN_H + BEVEL * 2

  const metalMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: METAL,
        metalness: 0.92,
        roughness: 0.28,
        envMapIntensity: 0.55,
      }),
    [],
  )

  const edgeMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: METAL_EDGE,
        metalness: 0.88,
        roughness: 0.35,
        envMapIntensity: 0.4,
      }),
    [],
  )

  const screenMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: texture,
        toneMapped: false,
      }),
    [texture],
  )

  useEffect(() => {
    return () => {
      metalMat.dispose()
      edgeMat.dispose()
      screenMat.dispose()
    }
  }, [metalMat, edgeMat, screenMat])

  const standNeck = 0.2
  const standFoot = 0.032
  const footY = -outerH * 0.5 - standNeck - standFoot * 0.5
  // Rest the foot on the ground (y ≈ 0); caller x/z used, y overridden
  const groupY = -footY + 0.018

  return (
    <group position={[position[0], groupY, position[2]]} rotation={rotation}>
      {/* Chassis / back of the set */}
      <mesh
        position={[0, 0, -BODY_DEPTH * 0.5 - 0.004]}
        castShadow
        receiveShadow
        material={metalMat}
      >
        <boxGeometry args={[outerW * 0.985, outerH * 0.985, BODY_DEPTH]} />
      </mesh>

      {/* Front bezel — screen sits on top so only a narrow metal rim shows */}
      <mesh position={[0, 0, 0]} castShadow receiveShadow material={edgeMat}>
        <boxGeometry args={[outerW, outerH, 0.016]} />
      </mesh>

      {/* Hairline face edge */}
      <mesh position={[0, 0, 0.009]} material={metalMat}>
        <boxGeometry args={[outerW + 0.004, outerH + 0.004, 0.003]} />
      </mesh>

      {/* Screen recessed just ahead of the bezel */}
      <mesh position={[0, 0, SCREEN_RECESS]} material={screenMat}>
        <planeGeometry args={[SCREEN_W, SCREEN_H]} />
      </mesh>

      {/* Thin stand neck */}
      <mesh position={[0, -outerH * 0.5 - standNeck * 0.5, -0.02]} material={metalMat}>
        <boxGeometry args={[0.07, standNeck, 0.035]} />
      </mesh>

      {/* Foot */}
      <mesh position={[0, footY, -0.01]} material={edgeMat}>
        <boxGeometry args={[0.52, standFoot, 0.2]} />
      </mesh>
    </group>
  )
}
