// Tiny UI sounds for PIP OS (synthesised; shares the music player's AudioContext and volume).
import { player } from './player'

type Note = [freq: number, at: number, dur: number]

function blips(notes: Note[], type: OscillatorType = 'square', vol = 0.06) {
  const ctx = player.context()
  if (!ctx) return
  const out = player.output()!
  const t0 = ctx.currentTime + 0.01
  for (const [f, at, dur] of notes) {
    const o = ctx.createOscillator()
    o.type = type
    o.frequency.value = f
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, t0 + at)
    g.gain.linearRampToValueAtTime(vol, t0 + at + 0.005)
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + at + dur)
    o.connect(g).connect(out)
    o.start(t0 + at)
    o.stop(t0 + at + dur + 0.02)
  }
}

export const sfx = {
  startup: () => blips([[523, 0, 0.12], [659, 0.1, 0.12], [784, 0.2, 0.12], [1047, 0.3, 0.35]], 'square', 0.05),
  open: () => blips([[660, 0, 0.05], [990, 0.04, 0.07]], 'triangle', 0.09),
  close: () => blips([[700, 0, 0.05], [440, 0.04, 0.08]], 'triangle', 0.08),
  click: () => blips([[1200, 0, 0.02]], 'square', 0.025),
  error: () => blips([[220, 0, 0.12], [180, 0.12, 0.18]], 'square', 0.05),
  shutdown: () => blips([[784, 0, 0.1], [659, 0.1, 0.1], [523, 0.2, 0.1], [392, 0.3, 0.3]], 'square', 0.05),
}
