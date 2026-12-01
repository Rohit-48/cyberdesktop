// PIP OS window manager + desktop state. Logical desktop is a fixed 640x560 canvas.
import { useSyncExternalStore } from 'react'

export const DESK_W = 640
export const DESK_H = 560
export const TASKBAR_H = 30

export type AppId = 'browser' | 'notepad' | 'music'
export type Win = { id: AppId; x: number; y: number; w: number; h: number; z: number; min: boolean; max: boolean; opening: boolean }
export type Wallpaper = 'dusk' | 'grid' | 'ocean'
export type Popup = null | 'start' | 'clock' | 'volume' | { kind: 'context'; x: number; y: number } | 'about'

export const APPS: Record<AppId, { title: string; label: string; w: number; h: number; x: number; y: number }> = {
  browser: { title: 'Pip Browser', label: 'Browser', w: 572, h: 486, x: 52, y: 12 },
  notepad: { title: 'Notepad', label: 'Notepad', w: 420, h: 330, x: 140, y: 64 },
  music: { title: 'Pip Tunes', label: 'Pip Tunes', w: 340, h: 400, x: 220, y: 40 },
}
export const APP_ORDER: AppId[] = ['browser', 'notepad', 'music']

type IconPos = Record<AppId, { x: number; y: number }>
const ICON_KEY = 'pipos.icons.v1'
const WALL_KEY = 'pipos.wallpaper.v1'
const defaultIcons: IconPos = { browser: { x: 10, y: 10 }, notepad: { x: 10, y: 84 }, music: { x: 10, y: 158 } }
const loadJSON = <T,>(k: string, d: T): T => {
  try {
    const v = JSON.parse(localStorage.getItem(k) || 'null')
    return v ?? d
  } catch {
    return d
  }
}

type State = {
  wins: Win[]
  focus: AppId | null
  popup: Popup
  z: number
  icons: IconPos
  selectedIcon: AppId | null
  wallpaper: Wallpaper
}

let state: State = {
  wins: [], focus: null, popup: null, z: 1,
  icons: { ...defaultIcons, ...loadJSON<Partial<IconPos>>(ICON_KEY, {}) },
  selectedIcon: null,
  wallpaper: loadJSON<Wallpaper>(WALL_KEY, 'dusk'),
}
const listeners = new Set<() => void>()
const set = (patch: Partial<State>) => {
  state = { ...state, ...patch }
  listeners.forEach((l) => l())
}
const patchWin = (id: AppId, patch: Partial<Win>) => set({ wins: state.wins.map((w) => (w.id === id ? { ...w, ...patch } : w)) })

export const os = {
  get: () => state,
  subscribe(l: () => void) {
    listeners.add(l)
    return () => {
      listeners.delete(l)
    }
  },
  open(id: AppId) {
    const z = state.z + 1
    if (state.wins.some((w) => w.id === id)) {
      patchWin(id, { min: false, z })
    } else {
      const d = APPS[id]
      set({ wins: [...state.wins, { id, x: d.x, y: d.y, w: d.w, h: d.h, z, min: false, max: false, opening: true }] })
      setTimeout(() => patchWin(id, { opening: false }), 30)
    }
    set({ focus: id, z, popup: null, selectedIcon: null })
  },
  close(id: AppId) {
    set({ wins: state.wins.filter((w) => w.id !== id), focus: state.focus === id ? null : state.focus })
  },
  focus(id: AppId) {
    const w = state.wins.find((v) => v.id === id)
    if (!w || (state.focus === id && w.z === state.z && !w.min)) return
    const z = state.z + 1
    patchWin(id, { z, min: false })
    set({ focus: id, z })
  },
  minimize(id: AppId) {
    patchWin(id, { min: true })
    if (state.focus === id) set({ focus: null })
  },
  toggleMax(id: AppId) {
    const w = state.wins.find((v) => v.id === id)
    if (w) patchWin(id, { max: !w.max })
  },
  setRect(id: AppId, r: Partial<Pick<Win, 'x' | 'y' | 'w' | 'h'>>) {
    patchWin(id, r)
  },
  taskbar(id: AppId) {
    const w = state.wins.find((v) => v.id === id)
    if (!w) return
    if (state.focus === id && !w.min) os.minimize(id)
    else os.focus(id)
  },
  popup(p: Popup) {
    set({ popup: p })
  },
  togglePopup(p: Exclude<Popup, null | { kind: 'context' }>) {
    set({ popup: state.popup === p ? null : p })
  },
  selectIcon(id: AppId | null) {
    if (state.selectedIcon !== id) set({ selectedIcon: id })
  },
  moveIcon(id: AppId, x: number, y: number) {
    const icons = { ...state.icons, [id]: { x, y } }
    set({ icons })
    localStorage.setItem(ICON_KEY, JSON.stringify(icons))
  },
  arrangeIcons() {
    set({ icons: { ...defaultIcons } })
    localStorage.removeItem(ICON_KEY)
  },
  setWallpaper(w: Wallpaper) {
    set({ wallpaper: w, popup: null })
    localStorage.setItem(WALL_KEY, JSON.stringify(w))
  },
  reset() {
    set({ popup: null, selectedIcon: null })
  },
}

export function useOs<T>(sel: (s: State) => T): T {
  return useSyncExternalStore(os.subscribe, () => sel(state))
}
