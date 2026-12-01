// Tiny toast channel: short messages shown at the bottom of the screen.
import { useSyncExternalStore } from 'react'

let current: { id: number; text: string } | null = null
const listeners = new Set<() => void>()
let timer = 0

export function toast(text: string, ms = 2200) {
  current = { id: Date.now(), text }
  listeners.forEach((l) => l())
  clearTimeout(timer)
  timer = window.setTimeout(() => {
    current = null
    listeners.forEach((l) => l())
  }, ms)
}

export function useToast() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => {
        listeners.delete(l)
      }
    },
    () => current,
  )
}
