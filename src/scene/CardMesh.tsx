import { useEffect, useMemo, useRef, type MutableRefObject } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import type { OracleCard } from '../data/cards'
import {
  CARD_DEPTH,
  CARD_HEIGHT,
  CARD_WIDTH,
  createCardFaceTexture,
} from '../textures/cardTextures'
import { writeFanPose } from './fanPose'
import type { Phase } from './types'

type CardMeshProps = {
  card: OracleCard
  index: number
  backMap: THREE.Texture
  scrollRef: MutableRefObject<number>
  phaseRef: MutableRefObject<Phase>
  selectedIndexRef: MutableRefObject<number | null>
  revealRef: MutableRefObject<number>
  faceTowardViewerRef: MutableRefObject<boolean>
  deckLen: number
  onPointerDown: (e: ThreeEvent<PointerEvent>) => void
  onPointerOver: (e: ThreeEvent<PointerEvent>, index: number) => void
  onClick: (e: ThreeEvent<MouseEvent>, card: OracleCard, index: number) => void
}

function setMaterialOpacity(mat: THREE.MeshStandardMaterial, opacity: number) {
  const needsTransparency = opacity < 0.999
  if (mat.transparent !== needsTransparency) {
    mat.transparent = needsTransparency
    mat.depthWrite = !needsTransparency
    mat.needsUpdate = true
  }
  mat.opacity = opacity
}

export function CardMesh({
  card,
  index,
  backMap,
  scrollRef,
  phaseRef,
  selectedIndexRef,
  revealRef,
  faceTowardViewerRef,
  deckLen,
  onPointerDown,
  onPointerOver,
  onClick,
}: CardMeshProps) {
  const group = useRef<THREE.Group>(null)
  const faceMap = useMemo(() => createCardFaceTexture(card), [card])

  const materials = useMemo(() => {
    const edge = new THREE.MeshStandardMaterial({
      color: '#8a6540',
      roughness: 0.55,
      metalness: 0.4,
      transparent: false,
      depthWrite: true,
    })
    const face = new THREE.MeshStandardMaterial({
      map: faceMap,
      roughness: 0.85,
      metalness: 0.05,
      transparent: false,
      depthWrite: true,
    })
    const back = new THREE.MeshStandardMaterial({
      map: backMap,
      roughness: 0.9,
      metalness: 0.08,
      transparent: false,
      depthWrite: true,
    })
    // BoxGeometry face order: +x, -x, +y, -y, +z, -z
    return [edge, edge.clone(), edge.clone(), edge.clone(), face, back] as [
      THREE.MeshStandardMaterial,
      THREE.MeshStandardMaterial,
      THREE.MeshStandardMaterial,
      THREE.MeshStandardMaterial,
      THREE.MeshStandardMaterial,
      THREE.MeshStandardMaterial,
    ]
  }, [faceMap, backMap])

  // Materials are recreated when the face changes; dispose the previous set.
  // Do not dispose shared face/back textures — those are owned by the cache / CardFan.
  useEffect(() => {
    return () => {
      for (const mat of materials) {
        mat.dispose()
      }
    }
  }, [materials])

  const tmpPos = useMemo(() => new THREE.Vector3(), [])
  const tmpRot = useMemo(() => new THREE.Euler(), [])

  useFrame((state) => {
    const g = group.current
    if (!g) return

    const phase = phaseRef.current
    const selected = selectedIndexRef.current === index
    const pose = writeFanPose(index, scrollRef.current, deckLen, tmpPos, tmpRot)
    const setEdgeColor = (hex: string) => {
      for (let i = 0; i < 4; i++) materials[i]!.color.set(hex)
    }

    if (phase === 'reveal' || phase === 'reshuffle') {
      const p = revealRef.current
      if (selected) {
        const towardGuide = faceTowardViewerRef.current
        const faceY = towardGuide ? Math.PI : 0
        const revealZ = towardGuide ? -1.55 : 1.55
        g.position.set(
          tmpPos.x * (1 - p),
          tmpPos.y * (1 - p) + 0.72 * p,
          tmpPos.z * (1 - p) + revealZ * p,
        )
        g.rotation.set(
          THREE.MathUtils.lerp(tmpRot.x, -0.08, p),
          THREE.MathUtils.lerp(tmpRot.y, faceY, p),
          THREE.MathUtils.lerp(tmpRot.z, 0, p),
        )
        g.scale.setScalar(THREE.MathUtils.lerp(pose.scale, 1.18, p))
        for (const mat of materials) setMaterialOpacity(mat, 1)
        setEdgeColor('#d4924a')
        g.visible = true
        g.renderOrder = 10
        return
      }

      const fade = 1 - Math.min(1, p * 1.45)
      if (fade < 0.02) {
        g.visible = false
        return
      }
      g.visible = true
      g.renderOrder = 0
      g.position.set(
        tmpPos.x * (1 + p * 0.35),
        tmpPos.y - p * 0.45,
        tmpPos.z - p * 0.85,
      )
      g.rotation.copy(tmpRot)
      g.scale.setScalar(pose.scale * (1 - p * 0.15))
      for (const mat of materials) setMaterialOpacity(mat, fade)
      setEdgeColor('#8a6540')
      return
    }

    // Entire deck stays visible; fisheye spacing compresses the edges.
    g.visible = true
    g.renderOrder = pose.highlight ? 2 : 0

    const breathe =
      pose.highlight ? Math.sin(state.clock.elapsedTime * 2.2) * 0.012 : 0
    g.position.set(tmpPos.x, tmpPos.y + breathe, tmpPos.z)
    g.rotation.copy(tmpRot)
    g.scale.setScalar(pose.scale)
    for (const mat of materials) setMaterialOpacity(mat, 1)
    setEdgeColor(pose.highlight ? '#d4924a' : '#8a6540')
  })

  return (
    <group
      ref={group}
      onPointerDown={(e) => onPointerDown(e)}
      onPointerOver={(e) => onPointerOver(e, index)}
      onClick={(e) => onClick(e, card, index)}
    >
      <mesh material={materials} castShadow receiveShadow>
        <boxGeometry args={[CARD_WIDTH, CARD_HEIGHT, CARD_DEPTH]} />
      </mesh>
    </group>
  )
}
