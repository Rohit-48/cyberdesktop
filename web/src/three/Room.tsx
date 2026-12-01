import { useLayoutEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF, useTexture } from '@react-three/drei'
import { Color, Material, Mesh, MeshBasicMaterial, NearestFilter, Object3D, SRGBColorSpace } from 'three'
import { store } from '../state/store'
import { CRTScreen } from './CRTScreen'
import { DeskHotspots } from './DeskHotspots'
import { CityWindow, DeskClock, Floater, HandheldScreen, LampBulb, NeonSign } from './Props'

const MODEL = '/models/room-opt.glb'
const DRACO = '/draco/' // self-hosted decoder, copied by `npm run sync-assets`
const TEXTURES = {
  room: '/textures/baked_room.jpg',
  computer: '/textures/baked_computer.jpg',
  props: '/textures/baked_props.jpg',
  city: '/textures/window_city.png',
}

type Parts = {
  baked: Mesh[]
  crt?: Mesh
  clock?: Mesh
  city?: Mesh
  bulb?: Mesh
  handheld?: Mesh
  neonText?: Mesh
  neonFrame?: Mesh
  cubes: Object3D[]
  clouds: Object3D[]
}

/** Top-level object of a (possibly multi-primitive) glTF node. */
const nodeOf = (m: Mesh, prefix: string) => (m.parent && m.parent.name.startsWith(prefix) ? m.parent : m)

export function Room() {
  const gltf = useGLTF(MODEL, DRACO)
  const tex = useTexture(TEXTURES)

  // Find meshes by material / mesh name (pure: no material assignment in here).
  const parts = useMemo(() => {
    const p: Parts = { baked: [], cubes: [], clouds: [] }
    const cubes = new Set<Object3D>()
    const clouds = new Set<Object3D>()
    gltf.scene.traverse((o) => {
      const m = o as Mesh
      if (!m.isMesh) return
      const mat = (m.userData.srcMaterial ??= (m.material as Material).name) as string
      if (m.name.startsWith('bake_')) p.baked.push(m)
      else if (mat === 'emit_crt_screen') p.crt = m
      else if (mat === 'emit_clock_digits') p.clock = m
      else if (mat === 'emit_window_city') p.city = m
      else if (mat === 'emit_lamp_bulb') p.bulb = m
      else if (mat === 'emit_handheld_screen') p.handheld = m
      else if (mat === 'emit_sign_neon') p.neonText = m
      else if (mat === 'emit_sign_neon_pink') p.neonFrame = m
      else if (mat === 'emit_glow_cube' || mat === 'symbol') cubes.add(nodeOf(m, 'glow_cube'))
      else if (mat.startsWith('emit_cloud')) clouds.add(nodeOf(m, 'pixel_cloud'))
    })
    p.cubes = [...cubes].sort((a, b) => a.name.localeCompare(b.name))
    p.clouds = [...clouds].sort((a, b) => a.name.localeCompare(b.name))
    return p
  }, [gltf])

  // Baked lighting already contains the Cycles look: unlit, no tone mapping. Keyed by MESH name
  // (gltf-transform dedup merges the three identical placeholder materials).
  const baked = useMemo(() => {
    for (const t of Object.values(tex)) {
      t.flipY = false
      t.colorSpace = SRGBColorSpace
      t.needsUpdate = true
    }
    tex.city.magFilter = NearestFilter
    const make = (map: typeof tex.room) => new MeshBasicMaterial({ map, toneMapped: false })
    return { bake_room: make(tex.room), bake_computer: make(tex.computer), bake_props: make(tex.props) } as Record<
      string,
      MeshBasicMaterial
    >
  }, [tex])
  useLayoutEffect(() => {
    for (const m of parts.baked) if (baked[m.name]) m.material = baked[m.name]
  }, [parts, baked])

  // Lamp off: baked light can't move, so cool + darken the whole room (reads as "light off").
  const tint = useMemo(() => ({ on: new Color(1, 1, 1), off: new Color(0.4, 0.42, 0.6) }), [])
  useFrame((_, dt) => {
    const target = store.get().lampOn ? tint.on : tint.off
    for (const m of Object.values(baked)) m.color.lerp(target, Math.min(1, dt * 6))
  })

  return (
    <group>
      <primitive object={gltf.scene} />
      {parts.crt && <CRTScreen mesh={parts.crt} />}
      {parts.neonText && parts.neonFrame && <NeonSign text={parts.neonText} frame={parts.neonFrame} />}
      {parts.bulb && <LampBulb mesh={parts.bulb} />}
      {parts.clock && <DeskClock mesh={parts.clock} />}
      {parts.handheld && <HandheldScreen mesh={parts.handheld} />}
      {parts.city && <CityWindow mesh={parts.city} texture={tex.city} />}
      {parts.cubes.map((c, i) => (
        <Floater key={c.uuid} object={c} id={`cube_${i}`} kind="cube" phase={i * 2.1} />
      ))}
      {parts.clouds.map((c, i) => (
        <Floater key={c.uuid} object={c} id={`cloud_${i}`} kind="cloud" phase={i * 3.3} />
      ))}
      <DeskHotspots />
    </group>
  )
}

useGLTF.preload(MODEL, DRACO)
