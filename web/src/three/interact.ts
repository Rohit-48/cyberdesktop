// Shared helpers for interactive scene objects.
import { useLayoutEffect } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import { Box3, BoxGeometry, Color, Material, Mesh, MeshBasicMaterial, Object3D, Vector3 } from 'three'
import { setCursor } from '../state/bridge'
import { store } from '../state/store'

/** Unlit HDR colour (> 1) that skips tone mapping, so it feeds the bloom pass. */
export function hdr(r: number, g: number, b: number) {
  return new MeshBasicMaterial({ color: new Color(r, g, b), toneMapped: false })
}

/**
 * Assign a material in a layout effect, never inside useMemo: StrictMode double-invokes memos,
 * which would leave the mesh showing a different material than the one being animated.
 */
export function useAssignMaterial(target: Mesh | Mesh[] | undefined, material: Material | undefined) {
  useLayoutEffect(() => {
    if (!target || !material) return
    for (const m of Array.isArray(target) ? target : [target]) m.material = material
  }, [target, material])
}

export const isHovered = (id: string) => store.get().hovered === id

/** Pointer handlers: hover state + pointer cursor, only while looking at the room. */
export function hoverHandlers(id: string) {
  return {
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation()
      if (store.get().view !== 'room') return
      store.set({ hovered: id })
      setCursor(true)
    },
    onPointerOut: () => {
      if (store.get().hovered === id) store.set({ hovered: null })
      setCursor(false)
    },
  }
}

/** Run an action on click (room view only) and swallow the event. */
export const clickHandler = (fn: () => void) => (e: ThreeEvent<MouseEvent>) => {
  e.stopPropagation()
  if (store.get().view === 'room') fn()
}

const invisible = new MeshBasicMaterial({ visible: false })

/** Invisible box around objects: a generous, cheap pointer target. */
export function hitBoxAround(objects: Object3D[], pad = 0.02) {
  const bb = new Box3()
  objects.forEach((o) => bb.expandByObject(o))
  const size = bb.getSize(new Vector3()).addScalar(pad * 2)
  const m = new Mesh(new BoxGeometry(size.x, size.y, Math.max(size.z, 0.02)), invisible)
  bb.getCenter(m.position)
  return m
}

export function hitBox(pos: [number, number, number], size: [number, number, number], yawDeg = 0) {
  const m = new Mesh(new BoxGeometry(...size), invisible)
  m.position.set(...pos)
  m.rotation.y = (yawDeg * Math.PI) / 180
  return m
}

/**
 * Exported geometry is in world space. Move it to a local pivot at its bounding-box centre so the object
 * can bob/spin in place. Idempotent (safe under StrictMode / HMR).
 */
export function recenter(object: Object3D): Vector3 {
  if (!object.userData.pivot) {
    const c = new Box3().setFromObject(object).getCenter(new Vector3())
    object.traverse((o) => {
      const m = o as Mesh
      if (m.isMesh) m.geometry.translate(-c.x, -c.y, -c.z)
    })
    object.position.copy(c)
    object.userData.pivot = c.clone()
  }
  return (object.userData.pivot as Vector3).clone()
}

export const ease = (cur: number, target: number, dt: number, speed = 8) =>
  cur + (target - cur) * Math.min(1, dt * speed)
