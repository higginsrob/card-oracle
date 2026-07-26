import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import type { OracleCard } from '../data/cards'
import { CardFan } from './CardFan'
import { NightBackdrop } from './NightBackdrop'
import { SceneReadySignal } from './SceneReadySignal'
import { SceneViewControls, type SceneViewSide } from './SceneViewControls'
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
  /** Chooser = face the fan; guide = opposite side (card backs). */
  viewSide?: SceneViewSide
  /** When false, cards ignore pointer selection. */
  interactive?: boolean
  /** TV behind the cards (faces the chooser / +Z). */
  frontVideo?: HTMLVideoElement | null
  /** Mirror the front TV (selfie). Off when showing a remote guest. */
  frontMirror?: boolean
  /** TV on the chooser side of the table (faces −Z / the guide). */
  oppositeVideo?: HTMLVideoElement | null
  oppositeMirror?: boolean
  /** Speech bubble on the TV facing this viewer. */
  speechBubble?: string | null
  /** Fired once sky assets + a few painted frames are ready. */
  onReady?: () => void
  /** Fired once cards finish animating back into the fan. */
  onReshuffleComplete?: () => void
}

export function OracleScene({
  deck,
  phase,
  selectedIndex,
  selectedId = null,
  focusIndex,
  onFocusIndexChange,
  onSelect,
  viewSide = 'chooser',
  interactive = true,
  frontVideo = null,
  frontMirror = true,
  oppositeVideo = null,
  oppositeMirror = true,
  speechBubble = null,
  onReady,
  onReshuffleComplete,
}: OracleSceneProps) {
  const cam = viewSide === 'guide' ? ([0, 1.35, -6.2] as const) : ([0, 1.35, 6.2] as const)

  return (
    <Canvas
      className="oracle-canvas"
      camera={{ position: [...cam], fov: 45, near: 0.1, far: 500 }}
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: false }}
      shadows
      onPointerDown={() => unlockAudio()}
      tabIndex={0}
      style={{ outline: 'none' }}
    >
      {onReady ? (
        <Suspense fallback={null}>
          <NightBackdrop />
          <SceneReadySignal onReady={onReady} />
        </Suspense>
      ) : (
        <Suspense fallback={null}>
          <NightBackdrop />
        </Suspense>
      )}

      {/* Tiny ambient only — key light comes from night.json's 4-spot rig */}
      <ambientLight intensity={0.08} color="#c8c0b0" />

      {/* Only the TV facing this viewer — never the chassis of the one behind you. */}
      {viewSide === 'chooser' && frontVideo ? (
        <WebcamTv
          video={frontVideo}
          position={[0, 0, FRONT_TV_Z]}
          rotation={[0.015, 0, 0]}
          mirror={frontMirror}
          speechBubble={speechBubble}
        />
      ) : null}

      {viewSide === 'guide' && oppositeVideo ? (
        <WebcamTv
          video={oppositeVideo}
          position={[0, 0, OPPOSITE_TV_Z]}
          rotation={[0.015, Math.PI, 0]}
          mirror={oppositeMirror}
          speechBubble={speechBubble}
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
          interactive={interactive}
          faceTowardViewer={viewSide === 'guide'}
          onReshuffleComplete={onReshuffleComplete}
        />
      </Suspense>

      <SceneViewControls viewSide={viewSide} />
    </Canvas>
  )
}
