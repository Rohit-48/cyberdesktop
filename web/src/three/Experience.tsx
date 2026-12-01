// Lazy-loaded chunk: all three.js code lives here so the loading screen paints instantly.
import { Suspense, useEffect, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { AdaptiveDpr, PerformanceMonitor, useProgress } from '@react-three/drei'
import cam from '../assets/camera.json'
import { store } from '../state/store'
import { CameraRig, Parallax } from './CameraRig'
import { Effects } from './Effects'
import { Room } from './Room'

function ProgressBridge() {
  const progress = useProgress((s) => s.progress)
  useEffect(() => store.set({ progress }), [progress])
  return null
}

function Ready() {
  useEffect(() => {
    // two frames so textures are uploaded before the loader fades; timer fallback for background tabs
    const done = () => store.set({ ready: true, progress: 100 })
    let id = requestAnimationFrame(() => {
      id = requestAnimationFrame(done)
    })
    const fallback = setTimeout(done, 1500)
    return () => {
      cancelAnimationFrame(id)
      clearTimeout(fallback)
    }
  }, [])
  return null
}

export default function Experience() {
  const [maxDpr, setMaxDpr] = useState(2)
  const [high, setHigh] = useState(true)
  return (
    <>
      <ProgressBridge />
      <Canvas
        flat // NoToneMapping: baked textures already carry the Cycles look
        dpr={[1, maxDpr]}
        performance={{ min: 0.5 }}
        gl={{ antialias: false, powerPreference: 'high-performance' }}
        camera={{ fov: cam.fov, near: cam.near, far: cam.far, position: cam.position as [number, number, number] }}
        onPointerMissed={() => store.set({ hovered: null })}
        onCreated={(s) => {
          if (import.meta.env.DEV) Object.assign(window, { __r3f: s })
        }}
      >
        <color attach="background" args={['#0b0718']} />
        <PerformanceMonitor
          flipflops={3}
          onDecline={() => setMaxDpr(1)}
          onIncline={() => setMaxDpr(2)}
          onFallback={() => {
            setMaxDpr(1)
            setHigh(false)
          }}
        >
          <AdaptiveDpr pixelated />
          <Suspense fallback={null}>
            <Parallax>
              <Room />
            </Parallax>
            <Ready />
          </Suspense>
          <CameraRig />
          <Effects high={high} />
        </PerformanceMonitor>
      </Canvas>
    </>
  )
}
