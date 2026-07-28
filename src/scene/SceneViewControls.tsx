import { useLayoutEffect, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'

export type SceneViewSide = 'chooser' | 'guide'
export type SceneViewPreset = 'table' | 'eightBall' | 'dice'

type ViewConfig = {
  target: [number, number, number]
  chooserCam: [number, number, number]
  guideCam: [number, number, number]
  minDistance: number
  maxDistance: number
  minPolar: number
  maxPolar: number
  /** Max yaw from the side's home azimuth (±radians). Keeps orbit on this side of the table. */
  azimuthSpan: number
}

const TABLE_VIEW: ViewConfig = {
  target: [0, 0.55, 0],
  chooserCam: [0, 1.35, 6.2],
  guideCam: [0, 1.35, -6.2],
  minDistance: 3.8,
  maxDistance: 9.5,
  minPolar: Math.PI * 0.3,
  maxPolar: Math.PI * 0.48,
  // ~72° — enough side glance, not enough to see the far side of the fan
  azimuthSpan: Math.PI * 0.4,
}

/** Elevated look-down framing for the magic 8-ball. */
const EIGHT_BALL_VIEW: ViewConfig = {
  target: [0, 1.05, 0],
  chooserCam: [0, 5.4, 2.15],
  guideCam: [0, 5.4, -2.15],
  minDistance: 3.2,
  maxDistance: 8.5,
  minPolar: Math.PI * 0.12,
  maxPolar: Math.PI * 0.42,
  azimuthSpan: Math.PI * 0.4,
}

/** Table framing that allows a steeper top-down look at the dice. */
const DICE_VIEW: ViewConfig = {
  target: [0, 0.55, 0],
  chooserCam: [0, 2.8, 5.2],
  guideCam: [0, 2.8, -5.2],
  minDistance: 3.2,
  maxDistance: 9.5,
  minPolar: Math.PI * 0.12,
  maxPolar: Math.PI * 0.48,
  azimuthSpan: Math.PI * 0.4,
}

/** Home azimuth: chooser faces +Z (0), guide faces −Z (π). */
function azimuthLimits(viewSide: SceneViewSide, span: number) {
  const home = viewSide === 'guide' ? Math.PI : 0
  return { minAzimuth: home - span, maxAzimuth: home + span }
}

type SceneViewControlsProps = {
  viewSide: SceneViewSide
  /** When false, orbit is frozen (e.g. while dragging the 8-ball). */
  enabled?: boolean
  preset?: SceneViewPreset
}

/**
 * Places the default camera on the chooser or guide side of the table
 * and keeps orbit focused on the play surface.
 */
export function SceneViewControls({
  viewSide,
  enabled = true,
  preset = 'table',
}: SceneViewControlsProps) {
  const camera = useThree((s) => s.camera)
  const controlsRef = useRef<OrbitControlsImpl>(null)
  const view =
    preset === 'eightBall'
      ? EIGHT_BALL_VIEW
      : preset === 'dice'
        ? DICE_VIEW
        : TABLE_VIEW
  const { minAzimuth, maxAzimuth } = azimuthLimits(viewSide, view.azimuthSpan)

  useLayoutEffect(() => {
    const pos = viewSide === 'guide' ? view.guideCam : view.chooserCam
    camera.position.set(...pos)
    camera.lookAt(...view.target)
    camera.updateProjectionMatrix()
    const controls = controlsRef.current
    if (controls) {
      controls.target.set(...view.target)
      controls.minDistance = view.minDistance
      controls.maxDistance = view.maxDistance
      controls.minPolarAngle = view.minPolar
      controls.maxPolarAngle = view.maxPolar
      controls.minAzimuthAngle = minAzimuth
      controls.maxAzimuthAngle = maxAzimuth
      controls.update()
    }
  }, [camera, viewSide, view, minAzimuth, maxAzimuth])

  useLayoutEffect(() => {
    const controls = controlsRef.current
    if (!controls) return
    controls.enabled = enabled
    controls.enableRotate = enabled
    controls.enableZoom = enabled
  }, [enabled])

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enablePan={false}
      enableZoom={enabled}
      enableRotate={enabled}
      enabled={enabled}
      minDistance={view.minDistance}
      maxDistance={view.maxDistance}
      minPolarAngle={view.minPolar}
      maxPolarAngle={view.maxPolar}
      minAzimuthAngle={minAzimuth}
      maxAzimuthAngle={maxAzimuth}
      rotateSpeed={0.55}
      zoomSpeed={0.65}
      target={view.target}
      keyEvents={false}
    />
  )
}
