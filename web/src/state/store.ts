// App-wide reactive state (no three.js imports: this module ships in the first, light chunk).
import { useSyncExternalStore } from 'react'

/** room -> zoomIn -> screen -> zoomOut -> room */
export type View = 'room' | 'zoomIn' | 'screen' | 'zoomOut'

export type AppState = {
  view: View
  hovered: string | null
  progress: number // asset loading 0..100
  ready: boolean // scene rendered, loader can fade
  lampOn: boolean
  neonOn: boolean
  clock24: boolean
}

let state: AppState = {
  view: 'room', hovered: null, progress: 0, ready: false, lampOn: true, neonOn: true, clock24: true,
}
const listeners = new Set<() => void>()

export const store = {
  get: () => state,
  set(patch: Partial<AppState>) {
    state = { ...state, ...patch }
    listeners.forEach((l) => l())
  },
  subscribe(l: () => void) {
    listeners.add(l)
    return () => {
      listeners.delete(l)
    }
  },
}

export function useStore<T>(selector: (s: AppState) => T): T {
  return useSyncExternalStore(store.subscribe, () => selector(state))
}

export const enterComputer = () => {
  if (state.view === 'room') store.set({ view: 'zoomIn', hovered: null })
}
export const leaveComputer = () => {
  if (state.view === 'screen' || state.view === 'zoomIn') store.set({ view: 'zoomOut', hovered: null })
}

/** Hover tooltips for everything clickable on the desk (ids may carry a _n suffix). */
export const HOTSPOT_LABELS: Record<string, string> = {
  crt: 'Computer — click to use',
  lamp: 'Desk lamp — light on / off',
  neon: 'Neon sign — on / off',
  clock: 'Clock — 12 / 24 h',
  headphones: 'Headphones — play / pause music',
  handheld: 'Handheld — next track',
  controller: 'Controller — make Pip jump',
  cube: 'Bolt cube — give it a spin',
  cloud: 'Pixel cloud — poke it',
  pip: 'Pip — say hi',
}
