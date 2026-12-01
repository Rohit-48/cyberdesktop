import { useEffect, useRef } from 'react'
import { HOTSPOT_LABELS, leaveComputer, useStore } from '../state/store'
import { useToast } from '../state/toast'

/** Hover label that follows the pointer. */
function Tooltip() {
  const hovered = useStore((s) => s.hovered)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const move = (e: PointerEvent) => {
      if (ref.current) ref.current.style.transform = `translate(${e.clientX + 14}px, ${e.clientY + 16}px)`
    }
    window.addEventListener('pointermove', move)
    return () => window.removeEventListener('pointermove', move)
  }, [])
  const label = hovered ? HOTSPOT_LABELS[hovered.replace(/_\d+$/, '')] : null
  return (
    <div
      ref={ref}
      className={`pointer-events-none fixed top-0 left-0 z-20 border border-neon/60 bg-ink/85 px-2 py-1 text-[11px] tracking-wider text-neon normal-case transition-opacity ${label ? 'opacity-100' : 'opacity-0'}`}
    >
      {label}
    </div>
  )
}

function Toast() {
  const t = useToast()
  return (
    <div
      className={`pointer-events-none fixed bottom-14 left-1/2 z-20 -translate-x-1/2 border-2 border-hot bg-ink/90 px-3 py-1.5 text-xs tracking-wider text-white normal-case transition-all duration-200 ${t ? 'opacity-100' : 'translate-y-2 opacity-0'}`}
      role="status"
    >
      {t?.text}
    </div>
  )
}

export function Overlay() {
  const ready = useStore((s) => s.ready)
  const view = useStore((s) => s.view)
  if (!ready) return null
  const inScreen = view === 'screen' || view === 'zoomIn'
  return (
    <div className="pointer-events-none fixed inset-0 z-10 font-pixel text-xs tracking-[0.25em] uppercase">
      {!inScreen && <div className="absolute top-3 left-3 text-[10px] text-white/50 sm:top-4 sm:left-4 sm:text-xs">Retro Desk</div>}
      {inScreen && (
        <button
          onClick={leaveComputer}
          aria-label="Back to the desk"
          className="pointer-events-auto absolute top-2 left-2 border border-neon/70 bg-ink/60 px-2 py-1 text-[10px] tracking-widest text-neon opacity-70 hover:bg-neon hover:text-ink hover:opacity-100"
        >
          {'< Desk'} <span className="hidden text-white/50 sm:inline">(Esc)</span>
        </button>
      )}
      {view === 'room' && (
        <>
          <div className="absolute bottom-3 left-1/2 w-[92%] -translate-x-1/2 animate-pulse text-center text-[9px] tracking-[0.15em] text-white/60 sm:bottom-5 sm:text-[11px] sm:tracking-[0.25em]">
            Click the monitor · hover anything on the desk
          </div>
          <Tooltip />
        </>
      )}
      <Toast />
    </div>
  )
}
