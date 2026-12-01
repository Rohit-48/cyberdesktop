import { lazy, Suspense, useEffect } from 'react'
import { os } from './os/osStore'
import * as bridge from './state/bridge'
import { leaveComputer, store, useStore } from './state/store'
import { LoadingScreen } from './ui/LoadingScreen'
import { Overlay } from './ui/Overlay'

const Experience = lazy(() => import('./three/Experience'))
const Desktop = lazy(() => import('./os/Desktop'))

if (import.meta.env.DEV) Object.assign(window, { __store: store, __os: os, __bridge: bridge }) // debug handles

const isTyping = (el: Element | null) =>
  !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || (el as HTMLElement).isContentEditable)

export default function App() {
  const progress = useStore((s) => s.progress)
  const ready = useStore((s) => s.ready)

  // Esc: leave a text field first, then close popups, then leave the computer.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      const v = store.get().view
      if (v === 'zoomIn') return leaveComputer()
      if (v !== 'screen') return
      if (isTyping(document.activeElement)) return (document.activeElement as HTMLElement).blur()
      if (os.get().popup) return os.popup(null)
      leaveComputer()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <main className="fixed inset-0 bg-ink">
      <Suspense fallback={null}>
        <Experience />
      </Suspense>
      {ready && (
        <Suspense fallback={null}>
          <Desktop />
        </Suspense>
      )}
      <Overlay />
      <LoadingScreen progress={progress} ready={ready} />
    </main>
  )
}
