import { useLayoutEffect } from 'react'
import { useLoader, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import nightUrl from '../assets/night.json?url'

type EditorExport = {
  scene: Record<string, unknown>
  project?: {
    shadows?: boolean
    shadowType?: number
    toneMapping?: number
    toneMappingExposure?: number
  }
}

const isCoarseMobile =
  typeof navigator !== 'undefined' &&
  (/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ||
    (typeof window !== 'undefined' && window.innerWidth < 700))

/** 4× 2048 shadow maps OOMs phones; keep desktop sharper. */
const SHADOW_MAP_SIZE = isCoarseMobile ? 512 : 1024

function disposeMaterial(material: THREE.Material) {
  const mat = material as THREE.MeshStandardMaterial & Record<string, unknown>
  for (const value of Object.values(mat)) {
    if (value instanceof THREE.Texture) value.dispose()
  }
  material.dispose()
}

function disposeObjectTree(root: THREE.Object3D) {
  root.traverse((child) => {
    const mesh = child as THREE.Mesh
    if (mesh.geometry) mesh.geometry.dispose()
    if (mesh.material) {
      const materials = Array.isArray(mesh.material)
        ? mesh.material
        : [mesh.material]
      for (const material of materials) disposeMaterial(material)
    }
    if (child instanceof THREE.SpotLight || child instanceof THREE.DirectionalLight) {
      const map = child.shadow.map
      if (map) {
        map.dispose()
        child.shadow.map = null
      }
    }
  })
}

/**
 * Applies night.json sky (blurred 360) + the full 4-spot lighting rig.
 */
export function NightBackdrop() {
  const { scene, gl } = useThree()
  const raw = useLoader(
    THREE.FileLoader,
    nightUrl,
    (loader) => {
      loader.setResponseType('json')
    },
  ) as unknown as EditorExport

  useLayoutEffect(() => {
    const objectLoader = new THREE.ObjectLoader()
    const parsed = objectLoader.parse(raw.scene) as THREE.Scene

    const prev = {
      background: scene.background,
      environment: scene.environment,
      backgroundBlurriness: scene.backgroundBlurriness,
      backgroundIntensity: scene.backgroundIntensity,
      toneMapping: gl.toneMapping,
      exposure: gl.toneMappingExposure,
    }

    const ownedTextures: THREE.Texture[] = []

    const prepareEnvMap = (tex: THREE.Texture) => {
      tex.mapping = THREE.EquirectangularReflectionMapping
      tex.colorSpace = THREE.SRGBColorSpace
      tex.needsUpdate = true
      ownedTextures.push(tex)
      return tex
    }

    const sky = parsed.background
    if (sky instanceof THREE.Texture) {
      scene.background = prepareEnvMap(sky)
    } else if (sky) {
      scene.background = sky
    }

    const exportObject = (raw.scene as { object?: Record<string, number> }).object
    scene.backgroundBlurriness =
      exportObject?.backgroundBlurriness ?? parsed.backgroundBlurriness ?? 0.18
    scene.backgroundIntensity =
      exportObject?.backgroundIntensity ?? parsed.backgroundIntensity ?? 0.06

    const env = parsed.environment
    if (env instanceof THREE.Texture) {
      scene.environment =
        env === sky ? prepareEnvMap(env.clone()) : prepareEnvMap(env)
    } else if (env) {
      scene.environment = env
    }

    if (raw.project?.toneMapping != null) {
      gl.toneMapping = raw.project.toneMapping as THREE.ToneMapping
    }
    if (raw.project?.toneMappingExposure != null) {
      gl.toneMappingExposure = raw.project.toneMappingExposure
    }

    if (raw.project?.shadows) {
      gl.shadowMap.enabled = true
      gl.shadowMap.type =
        (raw.project.shadowType as THREE.ShadowMapType | undefined) ??
        THREE.PCFSoftShadowMap
    }

    const root = new THREE.Group()
    root.name = 'NightWorld'

    for (const child of [...parsed.children]) {
      // Product Grid is editor placement helpers only
      if (child.name === 'Product Grid') continue

      if (child.name === 'Ground') {
        const ground = child as THREE.Mesh
        ground.receiveShadow = true
        ground.castShadow = false
        // Keep floor under the floating hand (cards sit above y ≈ 0.6)
        ground.position.y = 0
        root.add(ground)
        continue
      }

      if ((child as THREE.Light).isLight) {
        const light = child as THREE.SpotLight
        // Keep export intensities / angles / penumbra as authored
        light.castShadow = Boolean(raw.project?.shadows)
        if (light.castShadow) {
          light.shadow.mapSize.set(SHADOW_MAP_SIZE, SHADOW_MAP_SIZE)
          light.shadow.bias = -0.00015
          light.shadow.normalBias = 0.02
          light.shadow.radius = 2
        }

        root.add(light)
        // Aim at the floating card hand
        light.target.position.set(0, 0.55, 0)
        root.add(light.target)
      }
    }

    scene.add(root)

    return () => {
      scene.remove(root)
      disposeObjectTree(root)
      // Leftover parsed nodes that were never parented under root.
      disposeObjectTree(parsed)

      for (const tex of ownedTextures) {
        tex.dispose()
      }

      scene.background = prev.background
      scene.environment = prev.environment
      scene.backgroundBlurriness = prev.backgroundBlurriness
      scene.backgroundIntensity = prev.backgroundIntensity
      gl.toneMapping = prev.toneMapping
      gl.toneMappingExposure = prev.exposure
    }
  }, [raw, scene, gl])

  return null
}
