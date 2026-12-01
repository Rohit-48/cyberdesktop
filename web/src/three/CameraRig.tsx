import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { Group, PerspectiveCamera, Vector3 } from 'three'
import { easing } from 'maath'
import cam from '../assets/camera.json'
import { store, useStore } from '../state/store'
import { sceneRefs } from './sceneRefs'

const DEG = Math.PI / 180
export const HOME_POSITION = new Vector3(...(cam.position as [number, number, number]))
export const HOME_TARGET = new Vector3(...(cam.target as [number, number, number]))

/** Keep the Blender framing on any aspect ratio: preserve the horizontal FOV on narrow screens. */
function fitFov(aspect: number) {
  const v = cam.fov * DEG
  const needed = 2 * Math.atan(Math.tan((cam.fovHorizontal * DEG) / 2) / aspect)
  return Math.min(Math.max(v, needed), 75 * DEG) / DEG
}

export function CameraRig() {
  const controls = useRef<OrbitControlsImpl>(null)
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  const size = useThree((s) => s.size)
  const view = useStore((s) => s.view)
  const look = useRef(HOME_TARGET.clone())
  const saved = useRef({ pos: HOME_POSITION.clone(), target: HOME_TARGET.clone() })
  const tmp = useMemo(() => ({ center: new Vector3(), goal: new Vector3() }), [])
  const polar0 = useMemo(() => {
    const d = HOME_POSITION.clone().sub(HOME_TARGET)
    return Math.acos(d.y / d.length())
  }, [])

  useEffect(() => {
    camera.fov = fitFov(size.width / size.height)
    camera.updateProjectionMatrix()
  }, [camera, size])

  useEffect(() => {
    const c = controls.current
    if (view === 'zoomIn' && c) {
      saved.current.pos.copy(camera.position)
      saved.current.target.copy(c.target)
      look.current.copy(c.target)
    }
  }, [view, camera])

  useFrame((_, dt) => {
    const v = store.get().view
    const c = controls.current
    if (c) c.enabled = v === 'room'
    if (v === 'room') return
    const d = Math.min(dt, 0.05)
    const scr = sceneRefs.screen
    if ((v === 'zoomIn' || v === 'screen') && scr) {
      tmp.center.copy(scr.center).applyMatrix4(scr.mesh.matrixWorld)
      const halfV = Math.tan((camera.fov * DEG) / 2)
      // the glass fills ~93% of the tighter viewport dimension
      const dist = Math.max((scr.height * 0.54) / halfV, (scr.width * 0.54) / (halfV * camera.aspect))
      tmp.goal.set(tmp.center.x, tmp.center.y, tmp.center.z + dist)
      easing.damp3(camera.position, tmp.goal, 0.38, d)
      easing.damp3(look.current, tmp.center, 0.28, d)
      camera.lookAt(look.current)
      if (v === 'zoomIn' && camera.position.distanceTo(tmp.goal) < 0.003) store.set({ view: 'screen' })
    } else if (v === 'zoomOut') {
      easing.damp3(camera.position, saved.current.pos, 0.38, d)
      easing.damp3(look.current, saved.current.target, 0.28, d)
      camera.lookAt(look.current)
      if (camera.position.distanceTo(saved.current.pos) < 0.003) {
        camera.position.copy(saved.current.pos)
        camera.lookAt(saved.current.target)
        store.set({ view: 'room' })
      }
    }
  })

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      target={HOME_TARGET}
      enablePan={false}
      enableZoom={false}
      enableDamping
      dampingFactor={0.06}
      rotateSpeed={0.35}
      minAzimuthAngle={-0.4}
      maxAzimuthAngle={0.4}
      minPolarAngle={polar0 - 0.12}
      maxPolarAngle={polar0 + 0.06}
      regress
    />
  )
}

/** Subtle idle parallax: the diorama leans toward the mouse; settles when zoomed in. */
export function Parallax({ children }: { children: ReactNode }) {
  const group = useRef<Group>(null)
  useFrame(({ pointer }, dt) => {
    if (!group.current) return
    const active = store.get().view === 'room'
    easing.dampE(group.current.rotation, [active ? pointer.y * 0.012 : 0, active ? -pointer.x * 0.025 : 0, 0], 0.6, Math.min(dt, 0.05))
  })
  return (
    <group position={HOME_TARGET}>
      <group ref={group}>
        <group position={HOME_TARGET.clone().negate()}>{children}</group>
      </group>
    </group>
  )
}
