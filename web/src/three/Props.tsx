// Animated, interactive emissive props: neon sign, lamp bulb, clock, handheld, city window, floaters.
import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, Color, Material, Mesh, MeshBasicMaterial, Object3D, Texture } from 'three'
import { player } from '../audio/player'
import { createClockTexture, createHandheldTexture, createTrafficTexture } from '../game/liveTextures'
import { store } from '../state/store'
import { clickHandler, ease, hdr, hitBoxAround, hoverHandlers, isHovered, recenter, useAssignMaterial } from './interact'

// ------------------------------------------------------------------ neon sign: click toggles, flickers while on
export function NeonSign({ text, frame }: { text: Mesh; frame: Mesh }) {
  const cyan = useMemo(() => hdr(0.45, 2.4, 3.0), [])
  const pink = useMemo(() => hdr(2.8, 0.35, 2.0), [])
  useAssignMaterial(text, cyan)
  useAssignMaterial(frame, pink)
  const hit = useMemo(() => hitBoxAround([text, frame]), [text, frame])
  const f = useRef({ until: 0, next: 4, frameOnly: false, power: 1 })
  const base = useMemo(() => ({ cyan: cyan.color.clone(), pink: pink.color.clone() }), [cyan, pink])

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime
    const s = f.current
    const on = store.get().neonOn
    if (on && t > s.next) {
      s.until = t + 0.3 + Math.random() * 0.5
      s.frameOnly = Math.random() < 0.4
      s.next = t + 3 + Math.random() * 8
    }
    s.power = ease(s.power, on ? 1 : 0.03, dt, on ? 5 : 14)
    const k = t < s.until ? (Math.random() < 0.45 ? 0.12 : 1) : 1
    const hov = isHovered('neon') ? 1.2 : 1
    cyan.color.copy(base.cyan).multiplyScalar((s.frameOnly ? 1 : k) * hov * s.power)
    pink.color.copy(base.pink).multiplyScalar(k * hov * s.power)
  })

  return (
    <>
      <primitive object={text} />
      <primitive object={frame} />
      <primitive
        object={hit}
        {...hoverHandlers('neon')}
        onClick={clickHandler(() => {
          const on = !store.get().neonOn
          store.set({ neonOn: on })
          if (on) f.current.next = 0 // stutter back on like a real tube
        })}
      />
    </>
  )
}

// ------------------------------------------------------------------ lamp bulb: breathing glow, click toggles the lamp
export const toggleLamp = () => store.set({ lampOn: !store.get().lampOn })

export function LampBulb({ mesh }: { mesh: Mesh }) {
  const mat = useMemo(() => hdr(4.2, 2.3, 0.9), [])
  const base = useMemo(() => mat.color.clone(), [mat])
  useAssignMaterial(mesh, mat)
  const power = useRef(1)
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime
    power.current = ease(power.current, store.get().lampOn ? 1 : 0.02, dt, 12)
    const breathe = 1 + 0.06 * Math.sin(t * 1.25) + 0.02 * Math.sin(t * 3.1)
    mat.color.copy(base).multiplyScalar(breathe * power.current * (isHovered('lamp') ? 1.25 : 1))
  })
  return <primitive object={mesh} {...hoverHandlers('lamp')} onClick={clickHandler(toggleLamp)} />
}

// ------------------------------------------------------------------ desk clock: real local time, click = 12/24 h
export function DeskClock({ mesh }: { mesh: Mesh }) {
  const clock = useMemo(() => createClockTexture(), [])
  const mat = useMemo(
    () => new MeshBasicMaterial({ map: clock.tex, color: new Color(2.1, 2.1, 2.1), toneMapped: false }),
    [clock],
  )
  useAssignMaterial(mesh, mat)
  const acc = useRef(1)
  useFrame((_, dt) => {
    acc.current += dt
    if (acc.current < 0.25) return
    acc.current = 0
    clock.update(new Date(), store.get().clock24)
    mat.color.setScalar(isHovered('clock') ? 2.6 : 2.1)
  })
  return (
    <primitive
      object={mesh}
      {...hoverHandlers('clock')}
      onClick={clickHandler(() => {
        store.set({ clock24: !store.get().clock24 })
        acc.current = 1
      })}
    />
  )
}

// ------------------------------------------------------------------ handheld: live "now playing" LCD
export function HandheldScreen({ mesh }: { mesh: Mesh }) {
  const lcd = useMemo(() => createHandheldTexture(), [])
  const mat = useMemo(
    () => new MeshBasicMaterial({ map: lcd.tex, color: new Color(1.5, 1.5, 1.5), toneMapped: false }),
    [lcd],
  )
  useAssignMaterial(mesh, mat)
  const acc = useRef(1)
  useFrame((_, dt) => {
    acc.current += dt
    if (acc.current < 1 / 15) return
    acc.current = 0
    const s = player.getSnapshot()
    lcd.draw(s.playing, s.items[s.index]?.title ?? '', player.bars(6), performance.now() / 1000)
  })
  return <primitive object={mesh} />
}

// ------------------------------------------------------------------ city window with drifting traffic lights
export function CityWindow({ mesh, texture }: { mesh: Mesh; texture: Texture }) {
  const mat = useMemo(
    () => new MeshBasicMaterial({ map: texture, color: new Color(1.4, 1.4, 1.6), toneMapped: false }),
    [texture],
  )
  useAssignMaterial(mesh, mat)
  const traffic = useMemo(() => {
    const tex = createTrafficTexture()
    const overlay = new Mesh(
      mesh.geometry,
      new MeshBasicMaterial({
        map: tex, color: new Color(2.6, 2.6, 2.6), transparent: true, blending: AdditiveBlending,
        depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1,
      }),
    )
    overlay.renderOrder = 1
    return { overlay, tex }
  }, [mesh])
  useFrame((_, dt) => {
    traffic.tex.offset.x = (traffic.tex.offset.x + dt * 0.012) % 1
  })
  return (
    <>
      <primitive object={mesh} />
      <primitive object={traffic.overlay} />
    </>
  )
}

// ------------------------------------------------------------------ floaters: glow cubes (spin) and pixel clouds (squish)
type FloaterKind = 'cube' | 'cloud'

export function Floater({ object, id, kind, phase }: { object: Object3D; id: string; kind: FloaterKind; phase: number }) {
  const pivot = useMemo(() => recenter(object), [object])
  const meshes = useMemo(() => {
    const out: { mesh: Mesh; role: string }[] = []
    object.traverse((o) => {
      const m = o as Mesh
      if (!m.isMesh) return
      m.userData.role ??= (m.material as Material).name
      out.push({ mesh: m, role: m.userData.role as string })
    })
    return out
  }, [object])
  const mats = useMemo(
    (): Record<string, MeshBasicMaterial> =>
      kind === 'cube'
        ? { emit_glow_cube: hdr(2.6, 1.15, 0.05), symbol: new MeshBasicMaterial({ color: new Color(0.12, 0.05, 0.01), toneMapped: false }) }
        : { emit_cloud: hdr(1.25, 1.3, 1.4), emit_cloud_shade: hdr(0.62, 0.78, 1.05) },
    [kind],
  )
  const bases = useMemo(() => Object.fromEntries(Object.entries(mats).map(([k, m]) => [k, m.color.clone()])), [mats])
  useLayoutEffect(() => {
    for (const { mesh, role } of meshes) if (mats[role]) mesh.material = mats[role]
  }, [meshes, mats])
  const s = useRef({ spin: 0, squish: 0 })

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime
    const st = s.current
    const amp = kind === 'cloud' ? 0.008 : 0.006
    object.position.set(
      pivot.x + (kind === 'cloud' ? Math.sin(t * 0.35 + phase) * 0.012 : 0),
      pivot.y + Math.sin(t * 1.2 + phase) * amp,
      pivot.z,
    )
    st.spin *= Math.pow(0.04, dt)
    st.squish *= Math.pow(0.02, dt)
    if (kind === 'cube') object.rotation.y += (0.15 + st.spin) * dt
    const sq = Math.sin(st.squish * 20) * st.squish * 0.25
    object.scale.set(1 + sq, 1 - sq, 1 + sq)
    const k = (isHovered(id) ? 1.3 : 1) * (1 + Math.min(st.spin, 12) * 0.03)
    for (const [role, m] of Object.entries(mats)) m.color.copy(bases[role]).multiplyScalar(role === 'symbol' ? 1 : k)
  })

  return (
    <primitive
      object={object}
      {...hoverHandlers(id)}
      onClick={clickHandler(() => {
        if (kind === 'cube') s.current.spin += 14
        else s.current.squish = 1
      })}
    />
  )
}
