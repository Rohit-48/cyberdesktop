import { useEffect, useRef, useState } from 'react'
import { bake, PIP_PALETTE, PIP_RUN_A, PIP_RUN_B } from '../game/sprites'

const SEGMENTS = 20

function RunningPip() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const frames = [bake(PIP_RUN_A, PIP_PALETTE), bake(PIP_RUN_B, PIP_PALETTE)]
    const ctx = ref.current!.getContext('2d')!
    let i = 0
    const id = setInterval(() => {
      ctx.clearRect(0, 0, 12, 16)
      ctx.drawImage(frames[i++ % 2], 0, 0)
    }, 140)
    return () => clearInterval(id)
  }, [])
  return <canvas ref={ref} width={12} height={16} className="pixelated h-16 w-12" />
}

export function LoadingScreen({ progress, ready }: { progress: number; ready: boolean }) {
  const [gone, setGone] = useState(false)
  useEffect(() => {
    if (!ready) return
    const id = setTimeout(() => setGone(true), 700)
    return () => clearTimeout(id)
  }, [ready])
  if (gone) return null

  const filled = Math.round((Math.min(progress, 100) / 100) * SEGMENTS)
  const label = progress <= 0 ? 'BOOTING' : progress >= 100 ? 'READY' : 'LOADING'

  return (
    <div
      className={`fixed inset-0 z-20 flex flex-col items-center justify-center gap-6 bg-ink font-pixel text-neon transition-opacity duration-700 ${
        ready ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <RunningPip />
      <div className="text-sm tracking-[0.3em]">
        {label}
        <span className="animate-pulse">...</span>
      </div>
      <div className="flex gap-1 border-4 border-neon p-1" role="progressbar" aria-valuenow={Math.round(progress)}>
        {Array.from({ length: SEGMENTS }, (_, i) => (
          <div key={i} className={`h-5 w-3 ${i < filled ? (i < SEGMENTS * 0.7 ? 'bg-neon' : 'bg-hot') : 'bg-white/5'}`} />
        ))}
      </div>
      <div className="text-xs tracking-[0.25em] text-amber">{String(Math.round(progress)).padStart(3, '0')}%</div>
    </div>
  )
}
