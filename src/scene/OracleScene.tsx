import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import type { OracleCard } from '../data/cards'
import { CardFan } from './CardFan'
import { NightBackdrop } from './NightBackdrop'
import { FRONT_TV_Z, OPPOSITE_TV_Z, WebcamTv } from './WebcamTv'
import type { Phase } from './types'
import { unlockAudio } from '../audio/sounds'

type OracleSceneProps = {
  deck: OracleCard[]
  phase: Phase
  selectedIndex: number | null
  selectedId?: string | null
  focusIndex: number
  onFocusIndexChange: (index: number) => void
  onSelect: (card: OracleCard, index: number) => void
  /** TV behind the cards (faces the viewer). */
  frontVideo?: HTMLVideoElement | null
  /** Mirror the front TV (selfie). Off when showing a remote guest. */
  frontMirror?: boolean
  /** TV opposite the front set (faces back toward the table). */
  oppositeVideo?: HTMLVideoElement | null
}

export function OracleScene({
  deck,
  phase,
  selectedIndex,
  selectedId = null,
  focusIndex,
  onFocusIndexChange,
  onSelect,
  frontVideo = null,
  frontMirror = true,
  oppositeVideo = null,
}: OracleSceneProps) {
  return (
    <Canvas
      className="oracle-canvas"
      camera={{ position: [0, 1.35, 6.2], fov: 45, near: 0.1, far: 500 }}
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: false }}
      shadows
      onPointerDown={() => unlockAudio()}
      tabIndex={0}
      style={{ outline: 'none' }}
    >
      <Suspense fallback={null}>
        <NightBackdrop />
      </Suspense>

      {/* Tiny ambient only — key light comes from night.json's 4-spot rig */}
      <ambientLight intensity={0.08} color="#c8c0b0" />

      {frontVideo ? (
        <WebcamTv
          video={frontVideo}
          position={[0, 0, FRONT_TV_Z]}
          rotation={[0.015, 0, 0]}
          mirror={frontMirror}
        />
      ) : null}

      {oppositeVideo ? (
        <WebcamTv
          video={oppositeVideo}
          position={[0, 0, OPPOSITE_TV_Z]}
          rotation={[0.015, Math.PI, 0]}
          mirror
        />
      ) : null}

      <Suspense fallback={null}>
        <CardFan
          deck={deck}
          phase={phase}
          selectedIndex={selectedIndex}
          selectedId={selectedId}
          focusIndex={focusIndex}
          onFocusIndexChange={onFocusIndexChange}
          onSelect={onSelect}
        />
      </Suspense>

      <OrbitControls
        makeDefault
        enablePan={false}
        enableZoom
        enableRotate
        minDistance={4}
        maxDistance={12}
        minPolarAngle={Math.PI * 0.28}
        maxPolarAngle={Math.PI * 0.495}
        rotateSpeed={0.55}
        zoomSpeed={0.65}
        target={[0, 0.55, 0]}
        keyEvents={false}
      />
    </Canvas>
  )
}
