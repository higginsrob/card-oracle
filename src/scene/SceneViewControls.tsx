import { useLayoutEffect, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { FRONT_TV_Z, OPPOSITE_TV_Z } from './WebcamTv'

export type SceneViewSide = 'chooser' | 'guide'

const TARGET: [number, number, number] = [0, 0.55, 0]

/** Chooser stands on +Z looking toward the far TV; guide on −Z sees card backs. */
const CHOOSER_CAM: [number, number, number] = [0, 1.35, 6.2]
const GUIDE_CAM: [number, number, number] = [0, 1.35, -6.2]

/** Stay inside the room between the two wall TVs — never reach or pass behind them. */
const MIN_DISTANCE = 3.8
const MAX_DISTANCE = Math.min(9.5, Math.abs(FRONT_TV_Z) * 0.28, Math.abs(OPPOSITE_TV_Z) * 0.28)

type SceneViewControlsProps = {
  viewSide: SceneViewSide
}

/**
 * Places the default camera on the chooser or guide side of the table
 * and keeps orbit focused on the card hand.
 */
export function SceneViewControls({ viewSide }: SceneViewControlsProps) {
  const camera = useThree((s) => s.camera)
  const controlsRef = useRef<OrbitControlsImpl>(null)

  useLayoutEffect(() => {
    const pos = viewSide === 'guide' ? GUIDE_CAM : CHOOSER_CAM
    camera.position.set(...pos)
    camera.lookAt(...TARGET)
    camera.updateProjectionMatrix()
    const controls = controlsRef.current
    if (controls) {
      controls.target.set(...TARGET)
      controls.minDistance = MIN_DISTANCE
      controls.maxDistance = MAX_DISTANCE
      controls.update()
    }
  }, [camera, viewSide])

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enablePan={false}
      enableZoom
      enableRotate
      minDistance={MIN_DISTANCE}
      maxDistance={MAX_DISTANCE}
      minPolarAngle={Math.PI * 0.3}
      maxPolarAngle={Math.PI * 0.48}
      rotateSpeed={0.55}
      zoomSpeed={0.65}
      target={TARGET}
      keyEvents={false}
    />
  )
}
