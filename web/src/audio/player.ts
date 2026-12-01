// Singleton music player: WebAudio chiptune sequencer + user audio files, one master volume,
// one analyser (used by the player visualizer and the handheld on the desk).
// Lives outside React so music keeps playing when windows close or the camera leaves the screen.
import { noteFreq, stepSeconds, trackDuration, TRACKS, type Track } from './tracks'

export type PlaylistItem =
  | { kind: 'chip'; id: string; title: string; artist: string; track: Track }
  | { kind: 'file'; id: string; title: string; artist: string; url: string }

export type Repeat = 'all' | 'one' | 'off'

export type PlayerSnapshot = {
  items: PlaylistItem[]
  index: number
  playing: boolean
  volume: number
  shuffle: boolean
  repeat: Repeat
}

const LOOKAHEAD = 0.12

class Player {
  private snap: PlayerSnapshot = {
    items: TRACKS.map((t, i) => ({ kind: 'chip', id: `chip-${i}`, title: t.title, artist: t.artist, track: t })),
    index: 0,
    playing: false,
    volume: 0.6,
    shuffle: false,
    repeat: 'all',
  }
  private listeners = new Set<() => void>()
  private ctx?: AudioContext
  private master?: GainNode
  private analyser?: AnalyserNode
  private noiseBuf?: AudioBuffer
  private audioEl?: HTMLAudioElement
  private timer?: number
  private endTimer?: number
  private step = 0
  private nextTime = 0
  private startTime = 0
  private pausedAt = 0
  private bins = new Uint8Array(0)

  // ---------------------------------------------------------------- store plumbing
  subscribe = (l: () => void) => {
    this.listeners.add(l)
    return () => this.listeners.delete(l)
  }
  getSnapshot = () => this.snap
  private set(patch: Partial<PlayerSnapshot>) {
    this.snap = { ...this.snap, ...patch }
    this.listeners.forEach((l) => l())
  }
  get current() {
    return this.snap.items[this.snap.index]
  }

  // ---------------------------------------------------------------- audio graph (created on first user gesture)
  private ensure() {
    if (this.ctx) return this.ctx
    const ctx = new AudioContext()
    this.ctx = ctx
    this.master = ctx.createGain()
    this.master.gain.value = this.snap.volume
    this.analyser = ctx.createAnalyser()
    this.analyser.fftSize = 128
    this.analyser.smoothingTimeConstant = 0.75
    this.bins = new Uint8Array(this.analyser.frequencyBinCount)
    this.master.connect(this.analyser).connect(ctx.destination)
    this.noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const d = this.noiseBuf.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    this.audioEl = new Audio()
    this.audioEl.crossOrigin = 'anonymous'
    ctx.createMediaElementSource(this.audioEl).connect(this.master)
    this.audioEl.addEventListener('ended', () => this.handleEnded())
    this.audioEl.addEventListener('loadedmetadata', () => this.set({}))
    return ctx
  }

  /** Shared AudioContext for UI sounds (created lazily; call from a user gesture). */
  context(): AudioContext | null {
    try {
      const ctx = this.ensure()
      if (ctx.state !== 'running') void ctx.resume()
      return ctx
    } catch {
      return null
    }
  }
  /** Master output node (respects the volume slider). */
  output() {
    return this.master
  }

  // ---------------------------------------------------------------- transport
  duration(): number {
    const it = this.current
    if (!it) return 0
    if (it.kind === 'chip') return trackDuration(it.track)
    const d = this.audioEl?.duration
    return d && isFinite(d) ? d : 0
  }

  position(): number {
    const it = this.current
    if (!it) return 0
    if (it.kind === 'file') return this.audioEl?.currentTime ?? 0
    if (!this.snap.playing || !this.ctx) return this.pausedAt
    return Math.min(this.duration(), Math.max(0, this.ctx.currentTime - this.startTime))
  }

  async play() {
    const ctx = this.ensure()
    if (ctx.state !== 'running') await ctx.resume()
    const it = this.current
    if (!it) return
    if (it.kind === 'chip') this.startChip(it.track, this.pausedAt)
    else {
      if (this.audioEl!.src !== it.url) this.audioEl!.src = it.url
      await this.audioEl!.play().catch(() => undefined)
    }
    this.set({ playing: true })
  }

  pause() {
    if (!this.snap.playing) return
    const it = this.current
    if (it?.kind === 'chip') {
      this.pausedAt = this.position()
      this.stopChip()
    } else this.audioEl?.pause()
    this.set({ playing: false })
  }

  stop() {
    this.pause()
    this.pausedAt = 0
    if (this.audioEl) this.audioEl.currentTime = 0
    this.set({})
  }

  toggle() {
    return this.snap.playing ? this.pause() : this.play()
  }

  select(index: number, autoplay = true) {
    if (index < 0 || index >= this.snap.items.length) return
    const was = this.snap.playing
    this.stopChip()
    this.audioEl?.pause()
    this.pausedAt = 0
    this.set({ index, playing: false })
    const it = this.current
    if (it?.kind === 'file' && this.audioEl) {
      this.audioEl.src = it.url
      this.audioEl.currentTime = 0
    }
    if (autoplay || was) void this.play()
  }

  next() {
    const n = this.snap.items.length
    const i = this.snap.shuffle && n > 1
      ? (this.snap.index + 1 + Math.floor(Math.random() * (n - 1))) % n
      : (this.snap.index + 1) % n
    this.select(i)
  }

  prev() {
    if (this.position() > 3) return this.seek(0)
    const n = this.snap.items.length
    this.select((this.snap.index - 1 + n) % n)
  }

  seek(sec: number) {
    const it = this.current
    sec = Math.max(0, Math.min(sec, this.duration()))
    if (it?.kind === 'file') {
      if (this.audioEl) this.audioEl.currentTime = sec
    } else {
      this.pausedAt = sec
      if (this.snap.playing && it) this.startChip(it.track, sec)
    }
    this.set({})
  }

  setVolume(v: number) {
    v = Math.max(0, Math.min(1, v))
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.02)
    this.set({ volume: v })
  }
  setShuffle(shuffle: boolean) { this.set({ shuffle }) }
  cycleRepeat() {
    const order: Repeat[] = ['all', 'one', 'off']
    this.set({ repeat: order[(order.indexOf(this.snap.repeat) + 1) % order.length] })
  }

  addFiles(files: FileList | File[]) {
    const added: PlaylistItem[] = [...files]
      .filter((f) => f.type.startsWith('audio/') || /\.(mp3|ogg|wav|m4a|flac|webm)$/i.test(f.name))
      .map((f, i) => ({
        kind: 'file', id: `file-${Date.now()}-${i}`, title: f.name.replace(/\.[^.]+$/, ''),
        artist: 'Local file', url: URL.createObjectURL(f),
      }))
    if (!added.length) return 0
    this.set({ items: [...this.snap.items, ...added] })
    return added.length
  }

  removeItem(index: number) {
    const it = this.snap.items[index]
    if (!it || it.kind !== 'file') return
    if (index === this.snap.index) this.stop()
    URL.revokeObjectURL(it.url)
    const items = this.snap.items.filter((_, i) => i !== index)
    this.set({ items, index: Math.min(this.snap.index > index ? this.snap.index - 1 : this.snap.index, items.length - 1) })
  }

  /** n frequency bands in 0..1 (zeros when silent / not started). */
  bars(n: number): number[] {
    const out = new Array(n).fill(0)
    if (!this.analyser || !this.snap.playing) return out
    this.analyser.getByteFrequencyData(this.bins)
    const usable = Math.floor(this.bins.length * 0.75)
    for (let i = 0; i < n; i++) {
      const a = Math.floor((i / n) * usable), b = Math.max(a + 1, Math.floor(((i + 1) / n) * usable))
      let s = 0
      for (let k = a; k < b; k++) s += this.bins[k]
      out[i] = s / (b - a) / 255
    }
    return out
  }

  private handleEnded() {
    const { repeat, index, items } = this.snap
    if (repeat === 'one') { this.pausedAt = 0; this.set({ playing: false }); void this.play(); return }
    if (repeat === 'off' && index === items.length - 1 && !this.snap.shuffle) { this.stop(); return }
    this.next()
  }

  // ---------------------------------------------------------------- chiptune sequencer
  private stopChip() {
    if (this.timer) clearInterval(this.timer)
    if (this.endTimer) clearTimeout(this.endTimer)
    this.timer = this.endTimer = undefined
  }

  private startChip(tr: Track, fromSec: number) {
    const ctx = this.ensure()
    this.stopChip()
    const sd = stepSeconds(tr)
    const total = tr.lead.length * tr.loops
    this.step = Math.floor(fromSec / sd)
    this.nextTime = ctx.currentTime + 0.03
    this.startTime = this.nextTime - this.step * sd
    this.timer = window.setInterval(() => {
      while (this.nextTime < ctx.currentTime + LOOKAHEAD) {
        if (this.step >= total) {
          this.stopChip()
          this.endTimer = window.setTimeout(() => this.handleEnded(), Math.max(0, (this.nextTime - ctx.currentTime) * 1000))
          return
        }
        this.scheduleStep(tr, this.step % tr.lead.length, this.nextTime, sd)
        this.step++
        this.nextTime += sd
      }
    }, 25)
  }

  private holdLength(seq: string[], i: number) {
    let n = 1
    while (seq[(i + n) % seq.length] === '-' && n < seq.length) n++
    return n
  }

  private scheduleStep(tr: Track, s: number, t: number, sd: number) {
    const lead = noteFreq(tr.lead[s])
    if (lead) this.tone('square', lead, t, this.holdLength(tr.lead, s) * sd * 0.92, 0.07)
    const bass = noteFreq(tr.bass[s])
    if (bass) this.tone('triangle', bass, t, this.holdLength(tr.bass, s) * sd * 0.85, 0.22)
    const d = tr.drums[s]
    if (d === 'k') this.kick(t)
    else if (d === 's') this.noise(t, 0.12, 1200, 0.22)
    else if (d === 'h') this.noise(t, 0.035, 7000, 0.08)
  }

  private tone(type: OscillatorType, freq: number, t: number, dur: number, vol: number) {
    const ctx = this.ctx!
    const o = ctx.createOscillator()
    o.type = type
    o.frequency.value = freq
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(vol, t + 0.006)
    g.gain.setTargetAtTime(vol * 0.65, t + 0.01, 0.06)
    g.gain.setTargetAtTime(0, t + dur, 0.025)
    o.connect(g).connect(this.master!)
    o.start(t)
    o.stop(t + dur + 0.2)
  }

  private kick(t: number) {
    const ctx = this.ctx!
    const o = ctx.createOscillator()
    o.frequency.setValueAtTime(150, t)
    o.frequency.exponentialRampToValueAtTime(40, t + 0.12)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.55, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16)
    o.connect(g).connect(this.master!)
    o.start(t)
    o.stop(t + 0.2)
  }

  private noise(t: number, dur: number, hp: number, vol: number) {
    const ctx = this.ctx!
    const src = ctx.createBufferSource()
    src.buffer = this.noiseBuf!
    const f = ctx.createBiquadFilter()
    f.type = 'highpass'
    f.frequency.value = hp
    const g = ctx.createGain()
    g.gain.setValueAtTime(vol, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + dur)
    src.connect(f).connect(g).connect(this.master!)
    src.start(t, Math.random() * 0.5)
    src.stop(t + dur + 0.02)
  }
}

export const player = new Player()

export function formatTime(sec: number) {
  if (!isFinite(sec) || sec < 0) sec = 0
  return `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`
}
