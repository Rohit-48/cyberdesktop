import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { formatTime, player } from '../../audio/player'

export function MusicPlayer() {
  const s = useSyncExternalStore(player.subscribe, player.getSnapshot)
  const [pos, setPos] = useState(0)
  const [dur, setDur] = useState(player.duration())
  const [seeking, setSeeking] = useState<number | null>(null)
  const [msg, setMsg] = useState('')
  const viz = useRef<HTMLCanvasElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const current = s.items[s.index]

  // position + visualizer at display rate while the window is mounted
  useEffect(() => {
    let raf = 0
    let last = 0
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop)
      if (t - last < 33) return
      last = t
      setPos(player.position())
      setDur(player.duration())
      const c = viz.current
      if (!c) return
      const g = c.getContext('2d')!
      const n = 24
      const bars = player.bars(n)
      g.fillStyle = '#04060c'
      g.fillRect(0, 0, c.width, c.height)
      const bw = c.width / n
      bars.forEach((v, i) => {
        const h = Math.max(1, Math.round(v * (c.height - 2)))
        for (let y = 0; y < h; y += 3) {
          const k = y / c.height
          g.fillStyle = k > 0.7 ? '#ff40c0' : k > 0.4 ? '#ffd040' : '#40e0ff'
          g.fillRect(i * bw + 1, c.height - 1 - y - 2, bw - 2, 2)
        }
      })
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])

  useEffect(() => {
    if (!msg) return
    const id = setTimeout(() => setMsg(''), 2200)
    return () => clearTimeout(id)
  }, [msg])

  const shown = seeking ?? pos

  return (
    <div
      className="flex min-h-0 flex-1 flex-col gap-1.5 bg-[#d8ccb0] p-2 text-[12px]"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        const n = player.addFiles(e.dataTransfer.files)
        setMsg(n ? `Added ${n} file${n > 1 ? 's' : ''}` : 'No audio files found')
      }}
    >
      {/* LCD */}
      <div className="pip-lcd shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-[#40e0ff]">{s.playing ? '▶' : '❚❚'}</span>
          <div className="pip-marquee min-w-0 flex-1 overflow-hidden whitespace-nowrap">
            <span className={(current?.title.length ?? 0) > 24 ? 'pip-marquee-run' : ''}>
              {current ? `${current.title} — ${current.artist}` : 'No track'}
            </span>
          </div>
          <span className="tabular-nums text-[#ffd040]">{formatTime(shown)} / {formatTime(dur)}</span>
        </div>
        <canvas ref={viz} width={288} height={56} className="pixelated mt-1 h-14 w-full" />
      </div>

      {/* seek */}
      <input
        type="range"
        className="pip-range w-full shrink-0"
        min={0}
        max={Math.max(1, dur)}
        step={0.1}
        value={Math.min(shown, Math.max(1, dur))}
        aria-label="Seek"
        onChange={(e) => setSeeking(Number(e.target.value))}
        onPointerUp={() => { if (seeking !== null) player.seek(seeking); setSeeking(null) }}
        onKeyUp={() => { if (seeking !== null) player.seek(seeking); setSeeking(null) }}
      />

      {/* transport */}
      <div className="flex shrink-0 items-center gap-1">
        <button className="pip-btn w-8" onClick={() => player.prev()} aria-label="Previous">⏮</button>
        <button className="pip-btn w-10 font-bold" onClick={() => player.toggle()} aria-label={s.playing ? 'Pause' : 'Play'}>
          {s.playing ? '❚❚' : '▶'}
        </button>
        <button className="pip-btn w-8" onClick={() => player.stop()} aria-label="Stop">■</button>
        <button className="pip-btn w-8" onClick={() => player.next()} aria-label="Next">⏭</button>
        <button
          className={`pip-btn w-8 ${s.shuffle ? 'pip-btn-on' : ''}`}
          onClick={() => player.setShuffle(!s.shuffle)}
          aria-label="Shuffle"
          aria-pressed={s.shuffle}
          title="Shuffle"
        >⤮</button>
        <button className="pip-btn w-10 text-[10px]" onClick={() => player.cycleRepeat()} aria-label={`Repeat ${s.repeat}`} title="Repeat">
          {s.repeat === 'one' ? '↻1' : s.repeat === 'all' ? '↻' : '↻✕'}
        </button>
        <span className="ml-auto" aria-hidden>🔈</span>
        <input
          type="range"
          className="pip-range w-20"
          min={0}
          max={1}
          step={0.01}
          value={s.volume}
          onChange={(e) => player.setVolume(Number(e.target.value))}
          aria-label="Volume"
        />
      </div>

      {/* playlist */}
      <ol className="min-h-0 flex-1 overflow-auto bg-white p-0.5" aria-label="Playlist">
        {s.items.map((it, i) => (
          <li key={it.id} className={`flex items-center ${i === s.index ? 'bg-[#2e1a6a] text-white' : 'hover:bg-[#e8e0ff]'}`}>
            <button className="flex flex-1 items-center gap-2 truncate px-1.5 py-0.5 text-left" onClick={() => player.select(i)}>
              <span className="w-4 text-right opacity-60">{i + 1}</span>
              <span className="flex-1 truncate">{it.title}</span>
              <span className="text-[10px] opacity-60">{it.kind === 'chip' ? 'chiptune' : 'file'}</span>
            </button>
            {it.kind === 'file' && (
              <button className="px-1 text-[#a03040]" aria-label={`Remove ${it.title}`} onClick={() => player.removeItem(i)}>✕</button>
            )}
          </li>
        ))}
      </ol>

      <div className="flex shrink-0 items-center gap-2">
        <button className="pip-btn px-2" onClick={() => fileInput.current?.click()}>Add files…</button>
        <span className="truncate text-[10px] text-[#4a4a5a]">{msg || 'or drop audio files here'}</span>
      </div>
      <input
        ref={fileInput}
        type="file"
        accept="audio/*"
        multiple
        className="hidden"
        onChange={(e) => {
          const n = e.target.files ? player.addFiles(e.target.files) : 0
          setMsg(n ? `Added ${n} file${n > 1 ? 's' : ''}` : 'No audio files found')
          e.target.value = ''
        }}
      />
    </div>
  )
}
