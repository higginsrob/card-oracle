import { useEffect, useMemo, useState } from 'react'
import { Html } from '@react-three/drei'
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
  /** Optional speech-bubble caption for the person on this feed. */
  speechBubble?: string | null
}

/** Longer edge of the panel in world units (width if landscape, height if portrait). */
const LONG_EDGE = 14
const DEFAULT_ASPECT = 16 / 9

/** Very narrow black-metal bezel around the panel */
const BEVEL = 0.08
const BODY_DEPTH = 0.12
const SCREEN_RECESS = 0.016

const METAL = '#0c0c0e'
const METAL_EDGE = '#1c1c20'

/**
 * Distant “wall” TVs — well outside the card-orbit bubble so zoom/rotate
 * around the hand never clips through or reveals their backs.
 */
export const FRONT_TV_Z = -36
export const OPPOSITE_TV_Z = 36

function screenSizeForAspect(aspect: number): { w: number; h: number } {
  const a = aspect > 0 ? aspect : DEFAULT_ASPECT
  if (a >= 1) {
    return { w: LONG_EDGE, h: LONG_EDGE / a }
  }
  return { w: LONG_EDGE * a, h: LONG_EDGE }
}

function readVideoAspect(video: HTMLVideoElement): number | null {
  if (video.videoWidth > 0 && video.videoHeight > 0) {
    return video.videoWidth / video.videoHeight
  }
  const track = video.srcObject
  if (track instanceof MediaStream) {
    const settings = track.getVideoTracks()[0]?.getSettings()
    if (settings?.width && settings?.height) {
      return settings.width / settings.height
    }
  }
  return null
}

/**
 * Flat-screen TV: narrow black-metal bevel + chassis,
 * live VideoTexture sized to the stream's aspect (portrait or landscape).
 */
export function WebcamTv({
  video,
  position = [0, 0, FRONT_TV_Z],
  rotation = [0.015, 0, 0],
  mirror = true,
  speechBubble = null,
}: WebcamTvProps) {
  const [aspect, setAspect] = useState(() => readVideoAspect(video) ?? DEFAULT_ASPECT)

  useEffect(() => {
    const sync = () => {
      const next = readVideoAspect(video)
      if (next != null) setAspect(next)
    }
    sync()
    video.addEventListener('loadedmetadata', sync)
    video.addEventListener('loadeddata', sync)
    video.addEventListener('resize', sync)
    return () => {
      video.removeEventListener('loadedmetadata', sync)
      video.removeEventListener('loadeddata', sync)
      video.removeEventListener('resize', sync)
    }
  }, [video])

  const { w: screenW, h: screenH } = useMemo(() => screenSizeForAspect(aspect), [aspect])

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

  const outerW = screenW + BEVEL * 2
  const outerH = screenH + BEVEL * 2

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
  const groupY = -footY + 0.018
  const footWidth = Math.max(0.35, Math.min(0.7, outerW * 0.22))

  return (
    <group position={[position[0], groupY, position[2]]} rotation={rotation}>
      <mesh
        position={[0, 0, -BODY_DEPTH * 0.5 - 0.004]}
        castShadow
        receiveShadow
        material={metalMat}
      >
        <boxGeometry args={[outerW * 0.985, outerH * 0.985, BODY_DEPTH]} />
      </mesh>

      <mesh position={[0, 0, 0]} castShadow receiveShadow material={edgeMat}>
        <boxGeometry args={[outerW, outerH, 0.016]} />
      </mesh>

      <mesh position={[0, 0, 0.009]} material={metalMat}>
        <boxGeometry args={[outerW + 0.004, outerH + 0.004, 0.003]} />
      </mesh>

      <mesh position={[0, 0, SCREEN_RECESS]} material={screenMat}>
        <planeGeometry args={[screenW, screenH]} />
      </mesh>

      {speechBubble ? (
        <Html
          position={[0, screenH * 0.22, SCREEN_RECESS + 0.04]}
          center
          distanceFactor={18}
          style={{ pointerEvents: 'none' }}
          zIndexRange={[20, 0]}
        >
          <div className="tv-speech-bubble" role="status" aria-live="polite">
            <p className="tv-speech-bubble-text">{speechBubble}</p>
          </div>
        </Html>
      ) : null}

      <mesh position={[0, -outerH * 0.5 - standNeck * 0.5, -0.02]} material={metalMat}>
        <boxGeometry args={[0.07, standNeck, 0.035]} />
      </mesh>

      <mesh position={[0, footY, -0.01]} material={edgeMat}>
        <boxGeometry args={[footWidth, standFoot, 0.2]} />
      </mesh>
    </group>
  )
}
