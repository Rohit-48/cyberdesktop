// Non-reactive handles shared between the 3D scene and the DOM (no three.js imports).

export type Rect = { x: number; y: number; w: number; h: number }

/** On-screen rectangle of the CRT glass in CSS px; written every frame by the scene, read by the desktop. */
export const screenRect: Rect = { x: 0, y: 0, w: 0, h: 0 }
const rectListeners = new Set<(r: Rect) => void>()

export function setScreenRect(r: Rect) {
  const same = Math.abs(r.x - screenRect.x) < 0.2 && Math.abs(r.y - screenRect.y) < 0.2 &&
    Math.abs(r.w - screenRect.w) < 0.2 && Math.abs(r.h - screenRect.h) < 0.2
  if (same) return
  Object.assign(screenRect, r)
  rectListeners.forEach((l) => l(screenRect))
}

export function onScreenRect(l: (r: Rect) => void) {
  rectListeners.add(l)
  l(screenRect)
  return () => {
    rectListeners.delete(l)
  }
}

/** Scene actions callable from anywhere (set by the components that own them). */
export const sceneActions = {
  pipJump: null as null | (() => void),
}

export function setCursor(pointer: boolean) {
  document.body.style.cursor = pointer ? 'pointer' : ''
}
