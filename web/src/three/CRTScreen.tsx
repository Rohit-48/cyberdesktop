// The CRT: attract-mode game in the room, boot sequence while zooming in, and the projected glass
// rectangle that the DOM desktop (PIP OS) is laid over.
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  Box3, BoxGeometry, CanvasTexture, Mesh, MeshBasicMaterial, NearestFilter, PerspectiveCamera, SRGBColorSpace,
  ShaderMaterial, Vector3,
} from 'three'
import { drawTextCentered } from '../game/pixelFont'
import { createSideScroller, SCREEN_H, SCREEN_W } from '../game/sideScroller'
import { bake, PIP_PALETTE, PIP_STAND } from '../game/sprites'
import { sceneActions, setCursor, setScreenRect } from '../state/bridge'
import { enterComputer, store, useStore } from '../state/store'
import { useAssignMaterial } from './interact'
import { sceneRefs } from './sceneRefs'

const vertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

// scanlines, barrel distortion, RGB offset, vignette, faint flicker, channel-switch static; output > 1 for bloom
const fragment = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uTime, uBoost, uStatic;
  uniform vec2 uRes;
  varying vec2 vUv;
  float rand(vec2 co) { return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453); }
  vec2 barrel(vec2 uv) { vec2 c = uv * 2.0 - 1.0; c *= 1.0 + 0.06 * dot(c, c); return c * 0.5 + 0.5; }
  void main() {
    vec2 uv = barrel(vUv);
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
    float off = (0.9 + 0.4 * sin(uTime * 1.7)) / uRes.x;
    vec3 col = vec3(texture2D(uMap, uv + vec2(off, 0.0)).r, texture2D(uMap, uv).g, texture2D(uMap, uv - vec2(off, 0.0)).b);
    col *= 0.78 + 0.22 * pow(sin(uv.y * uRes.y * 3.14159265), 2.0);
    vec2 v = uv * (1.0 - uv.yx);
    col *= clamp(pow(v.x * v.y * 18.0, 0.28), 0.0, 1.0);
    col *= 0.975 + 0.025 * sin(uTime * 55.0) + 0.012 * rand(vec2(uTime, 1.0));
    col = mix(col, vec3(rand(floor(uv * uRes) + fract(uTime * 13.0) * 91.0) * 0.9), uStatic);
    gl_FragColor = vec4(col * uBoost, 1.0);
  }
`

const BOOST = 1.5

export function CRTScreen({ mesh }: { mesh: Mesh }) {
  const view = useStore((s) => s.view)
  const game = useMemo(() => createSideScroller(), [])
  const staticT = useRef(0)
  const bootT = useRef(0)

  const { ctx, texture, material } = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = SCREEN_W
    canvas.height = SCREEN_H
    const ctx = canvas.getContext('2d')!
    const texture = new CanvasTexture(canvas)
    texture.flipY = false // glTF UV convention
    texture.colorSpace = SRGBColorSpace
    texture.magFilter = texture.minFilter = NearestFilter
    texture.generateMipmaps = false
    const material = new ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      uniforms: {
        uMap: { value: texture }, uTime: { value: 0 }, uBoost: { value: BOOST }, uStatic: { value: 0 },
        uRes: { value: [SCREEN_W, SCREEN_H] },
      },
      toneMapped: false,
    })
    return { ctx, texture, material }
  }, [])
  useAssignMaterial(mesh, material)

  // glass geometry: corners for projection + an invisible click box over the whole monitor
  const { corners, hit, info } = useMemo(() => {
    mesh.geometry.computeBoundingBox()
    const bb = mesh.geometry.boundingBox as Box3
    const size = bb.getSize(new Vector3())
    const center = bb.getCenter(new Vector3())
    const corners = [0, 1, 2, 3, 4, 5, 6, 7].map(
      (i) => new Vector3(i & 1 ? bb.max.x : bb.min.x, i & 2 ? bb.max.y : bb.min.y, i & 4 ? bb.max.z : bb.min.z),
    )
    const hit = new Mesh(new BoxGeometry(size.x * 1.38, size.y * 1.5, 0.36), new MeshBasicMaterial({ visible: false }))
    hit.position.copy(center).add(new Vector3(0, -0.02, -0.17))
    return { corners, hit, info: { mesh, center, width: size.x, height: size.y } }
  }, [mesh])
  // publish on every mount (survives StrictMode / hot reload); the camera rig reads it in useFrame
  useEffect(() => {
    sceneRefs.screen = info
    return () => {
      if (sceneRefs.screen === info) sceneRefs.screen = null
    }
  }, [info])

  useEffect(() => {
    staticT.current = 0.3
    bootT.current = 0
  }, [view])

  useEffect(() => {
    sceneActions.pipJump = () => game.jump()
    return () => {
      sceneActions.pipJump = null
    }
  }, [game])

  const tmp = useMemo(() => new Vector3(), [])
  useFrame((state, dt) => {
    const d = Math.min(dt, 0.05)
    bootT.current += d
    if (view === 'zoomIn') drawBoot(ctx, bootT.current)
    else if (view === 'screen') drawWallpaper(ctx)
    else {
      game.update(d)
      game.draw(ctx)
    }
    texture.needsUpdate = true
    staticT.current = Math.max(0, staticT.current - d)
    const u = material.uniforms
    u.uTime.value = state.clock.elapsedTime
    u.uStatic.value = Math.min(1, staticT.current / 0.25)
    const hovered = store.get().hovered === 'crt' && view === 'room'
    u.uBoost.value += (BOOST + (hovered ? 0.35 : 0) - u.uBoost.value) * Math.min(1, d * 10)

    if (view === 'zoomIn' || view === 'screen') {
      const cam = state.camera as PerspectiveCamera
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
      for (const c of corners) {
        tmp.copy(c).applyMatrix4(mesh.matrixWorld).project(cam)
        const px = (tmp.x * 0.5 + 0.5) * state.size.width
        const py = (-tmp.y * 0.5 + 0.5) * state.size.height
        x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py)
      }
      const inset = 0.035 // clear the curved bezel edge
      const w = x1 - x0, h = y1 - y0
      setScreenRect({ x: x0 + w * inset, y: y0 + h * inset, w: w * (1 - 2 * inset), h: h * (1 - 2 * inset) })
    }
  })

  const over = () => {
    if (store.get().view !== 'room') return
    store.set({ hovered: 'crt' })
    setCursor(true)
  }
  const out = () => {
    if (store.get().hovered === 'crt') store.set({ hovered: null })
    setCursor(false)
  }
  return (
    <>
      <primitive object={hit} onClick={enterComputer} onPointerOver={over} onPointerOut={out} />
      <primitive object={mesh} onClick={enterComputer} />
    </>
  )
}

// ------------------------------------------------------------------ canvas frames shown while the DOM desktop takes over
let pipBig: HTMLCanvasElement | null = null

function wallpaper(g: CanvasRenderingContext2D) {
  const grad = g.createLinearGradient(0, 0, SCREEN_W, SCREEN_H)
  grad.addColorStop(0, '#2e1a6a')
  grad.addColorStop(0.45, '#3a2a8a')
  grad.addColorStop(1, '#1a6a7a')
  g.fillStyle = grad
  g.fillRect(0, 0, SCREEN_W, SCREEN_H)
}

function drawWallpaper(g: CanvasRenderingContext2D) {
  wallpaper(g)
  g.fillStyle = '#d8ccb0'
  g.fillRect(0, SCREEN_H - 12, SCREEN_W, 12)
}

function drawBoot(g: CanvasRenderingContext2D, t: number) {
  g.imageSmoothingEnabled = false
  if (t < 0.3) {
    g.fillStyle = '#04060c'
    g.fillRect(0, 0, SCREEN_W, SCREEN_H)
    if (Math.floor(t * 10) % 2) {
      g.fillStyle = '#c0c0ff'
      g.fillRect(8, 10, 5, 7)
    }
    return
  }
  wallpaper(g)
  pipBig ??= bake(PIP_STAND, PIP_PALETTE, 3)
  g.drawImage(pipBig, (SCREEN_W - 36) >> 1, 58)
  drawTextCentered(g, 118, 'PIP OS', '#ffffff', 2, '#ff3aa0')
  const p = Math.min(1, (t - 0.3) / 0.6)
  g.fillStyle = '#1a1030'; g.fillRect(78, 146, 100, 8)
  g.fillStyle = '#40e0ff'; g.fillRect(80, 148, Math.round(96 * p), 4)
  drawTextCentered(g, 162, p < 1 ? 'STARTING...' : 'WELCOME', '#c0c0ff')
}
