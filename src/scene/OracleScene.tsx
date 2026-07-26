import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import type { OracleCard } from '../data/cards'
import { CardFan } from './CardFan'
import { NightBackdrop } from './NightBackdrop'
import type { Phase } from './types'
import { unlockAudio } from '../audio/sounds'

type OracleSceneProps = {
  deck: OracleCard[]
  phase: Phase
  selectedIndex: number | null
  scrubbing: boolean
  onScrubbingChange: (scrubbing: boolean) => void
  onSelect: (card: OracleCard, index: number) => void
}

export function OracleScene({
  deck,
  phase,
  selectedIndex,
  scrubbing,
  onScrubbingChange,
  onSelect,
}: OracleSceneProps) {
  return (
    <Canvas
      className="oracle-canvas"
      camera={{ position: [0, 1.35, 6.2], fov: 45, near: 0.1, far: 500 }}
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: false }}
      shadows
      onPointerDown={() => unlockAudio()}
    >
      <Suspense fallback={null}>
        <NightBackdrop />
      </Suspense>

      {/* Tiny ambient only — key light comes from night.json's 4-spot rig */}
      <ambientLight intensity={0.08} color="#c8c0b0" />

      <Suspense fallback={null}>
        <CardFan
          deck={deck}
          phase={phase}
          selectedIndex={selectedIndex}
          onSelect={onSelect}
          onScrubbingChange={onScrubbingChange}
        />
      </Suspense>

      <OrbitControls
        makeDefault
        enablePan={false}
        enableZoom
        enableRotate={phase === 'fan' && !scrubbing}
        minDistance={4}
        maxDistance={12}
        minPolarAngle={Math.PI * 0.28}
        maxPolarAngle={Math.PI * 0.495}
        rotateSpeed={0.55}
        zoomSpeed={0.65}
        target={[0, 0.55, 0]}
      />
    </Canvas>
  )
}
