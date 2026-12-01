// PIP OS: a real DOM desktop laid exactly over the CRT glass while the camera is zoomed in.
import { useEffect, useRef, useState, useSyncExternalStore, type MouseEvent as RMouseEvent, type PointerEvent as RPointerEvent } from 'react'
import { player } from '../audio/player'
import { sfx } from '../audio/sfx'
import { onScreenRect } from '../state/bridge'
import { leaveComputer, store, useStore } from '../state/store'
import { Browser } from './apps/Browser'
import { MusicPlayer } from './apps/MusicPlayer'
import { Notepad } from './apps/Notepad'
import { ICONS } from './icons'
import { APP_ORDER, APPS, DESK_H, DESK_W, TASKBAR_H, os, useOs, type AppId, type Wallpaper } from './osStore'
import { ScaleContext, Window } from './Window'

const coarse = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches
const WALLPAPERS: Record<Wallpaper, string> = { dusk: 'Dusk', grid: 'Synth grid', ocean: 'Deep sea' }

const openApp = (id: AppId) => {
  if (!os.get().wins.some((w) => w.id === id)) sfx.open()
  os.open(id)
}
const shutDown = () => {
  sfx.shutdown()
  os.reset()
  leaveComputer()
}

// ------------------------------------------------------------------ desktop icon (drag to move, double-click to open)
function DesktopIcon({ id, scale }: { id: AppId; scale: { current: { x: number; y: number } } }) {
  const pos = useOs((s) => s.icons[id])
  const selected = useOs((s) => s.selectedIcon === id)
  const drag = useRef<{ px: number; py: number; x: number; y: number; moved: boolean } | null>(null)
  const down = (e: RPointerEvent) => {
    if (e.button !== 0) return
    e.stopPropagation()
    os.selectIcon(id)
    os.popup(null)
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    drag.current = { px: e.clientX, py: e.clientY, x: pos.x, y: pos.y, moved: false }
  }
  const move = (e: RPointerEvent) => {
    const d = drag.current
    if (!d) return
    const dx = (e.clientX - d.px) / scale.current.x, dy = (e.clientY - d.py) / scale.current.y
    if (!d.moved && Math.hypot(dx, dy) < 4) return
    d.moved = true
    os.moveIcon(id, Math.round(Math.max(0, Math.min(DESK_W - 72, d.x + dx))), Math.round(Math.max(0, Math.min(DESK_H - TASKBAR_H - 70, d.y + dy))))
  }
  const up = () => {
    const d = drag.current
    drag.current = null
    if (d && !d.moved && coarse) openApp(id) // touch: single tap opens
  }
  return (
    <button
      className={`pip-icon absolute touch-none ${selected ? 'pip-icon-on' : ''}`}
      style={{ left: pos.x, top: pos.y }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onDoubleClick={() => openApp(id)}
      onKeyDown={(e) => e.key === 'Enter' && openApp(id)}
      aria-label={`Open ${APPS[id].title}`}
    >
      <img src={ICONS[id]()} alt="" className="pixelated h-8 w-8" draggable={false} />
      <span>{APPS[id].label}</span>
    </button>
  )
}

// ------------------------------------------------------------------ tray: music, volume, clock + calendar
function Tray() {
  const music = useSyncExternalStore(player.subscribe, player.getSnapshot)
  const h24 = useStore((s) => s.clock24)
  const popup = useOs((s) => s.popup)
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])
  const time = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: !h24 })
  return (
    <div className="flex items-center gap-1">
      <button className="pip-tray max-w-[140px] truncate" title={music.playing ? 'Pause music' : 'Play music'} onClick={() => void player.toggle()}>
        {music.playing ? `♪ ${music.items[music.index]?.title}` : '♪'}
      </button>
      <button className={`pip-tray ${popup === 'volume' ? 'pip-btn-on' : ''}`} aria-label="Volume" onClick={(e) => { e.stopPropagation(); os.togglePopup('volume') }}>
        {music.volume === 0 ? '🔇' : music.volume < 0.4 ? '🔈' : '🔊'}
      </button>
      <button className={`pip-tray tabular-nums ${popup === 'clock' ? 'pip-btn-on' : ''}`} title={now.toDateString()} onClick={(e) => { e.stopPropagation(); os.togglePopup('clock') }}>
        {time}
      </button>
    </div>
  )
}

function VolumePopup() {
  const vol = useSyncExternalStore(player.subscribe, () => player.getSnapshot().volume)
  return (
    <div className="pip-popup absolute right-16 bottom-[32px] z-[9999] flex w-12 flex-col items-center gap-1 py-2" onPointerDown={(e) => e.stopPropagation()}>
      <span className="text-[10px]">{Math.round(vol * 100)}</span>
      <input
        type="range" min={0} max={1} step={0.01} value={vol} aria-label="Master volume"
        className="pip-range h-24" style={{ writingMode: 'vertical-lr', direction: 'rtl' }}
        onChange={(e) => player.setVolume(Number(e.target.value))}
      />
      <button className="pip-btn w-9 text-[10px]" onClick={() => player.setVolume(vol === 0 ? 0.6 : 0)}>{vol === 0 ? 'On' : 'Mute'}</button>
    </div>
  )
}

function ClockPopup() {
  const h24 = useStore((s) => s.clock24)
  const now = new Date()
  const y = now.getFullYear(), m = now.getMonth()
  const first = new Date(y, m, 1).getDay()
  const days = new Date(y, m + 1, 0).getDate()
  const cells = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)]
  return (
    <div className="pip-popup absolute right-1 bottom-[32px] z-[9999] w-52 p-2" onPointerDown={(e) => e.stopPropagation()}>
      <div className="pip-dialog-title">{now.toLocaleDateString([], { month: 'long', year: 'numeric' })}</div>
      <div className="grid grid-cols-7 gap-px text-center text-[10px]">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <b key={i}>{d}</b>)}
        {cells.map((d, i) => (
          <span key={i} className={d === now.getDate() ? 'bg-[#2e1a6a] text-white' : ''}>{d ?? ''}</span>
        ))}
      </div>
      <label className="mt-2 flex items-center gap-1 text-[11px]">
        <input type="checkbox" checked={h24} onChange={(e) => store.set({ clock24: e.target.checked })} /> 24-hour clock
      </label>
    </div>
  )
}

function StartMenu() {
  return (
    <div className="pip-popup absolute bottom-[30px] left-0 z-[9999] flex w-56" onPointerDown={(e) => e.stopPropagation()}>
      <div className="pip-start-side">PIP OS</div>
      <div className="flex-1 py-1">
        {APP_ORDER.map((id) => (
          <button key={id} className="pip-menuitem" onClick={() => openApp(id)}>
            <span className="flex items-center gap-2"><img src={ICONS[id]()} alt="" className="pixelated h-6 w-6" />{APPS[id].title}</span>
          </button>
        ))}
        <hr className="my-1 border-[#9a8f78]" />
        <button className="pip-menuitem" onClick={() => os.popup('about')}><span className="flex items-center gap-2"><span className="w-6 text-center">ℹ</span>About PIP OS</span></button>
        <button className="pip-menuitem" onClick={shutDown}><span className="flex items-center gap-2"><span className="w-6 text-center">⏻</span>Shut down</span></button>
      </div>
    </div>
  )
}

function ContextMenu({ x, y }: { x: number; y: number }) {
  const wallpaper = useOs((s) => s.wallpaper)
  const left = Math.min(x, DESK_W - 180), top = Math.min(y, DESK_H - TASKBAR_H - 190)
  return (
    <div className="pip-popup absolute z-[9999] w-44 py-1" style={{ left, top }} onPointerDown={(e) => e.stopPropagation()}>
      <button className="pip-menuitem" onClick={() => openApp('notepad')}>New note</button>
      <button className="pip-menuitem" onClick={() => openApp('browser')}>Open browser</button>
      <button className="pip-menuitem" onClick={() => openApp('music')}>Play music</button>
      <hr className="my-1 border-[#9a8f78]" />
      <div className="px-2 text-[10px] text-[#6a6070]">Wallpaper</div>
      {(Object.keys(WALLPAPERS) as Wallpaper[]).map((w) => (
        <button key={w} className="pip-menuitem" onClick={() => os.setWallpaper(w)}>{wallpaper === w ? '● ' : '○ '}{WALLPAPERS[w]}</button>
      ))}
      <hr className="my-1 border-[#9a8f78]" />
      <button className="pip-menuitem" onClick={() => { os.arrangeIcons(); os.popup(null) }}>Arrange icons</button>
      <button className="pip-menuitem" onClick={() => os.popup('about')}>About PIP OS</button>
    </div>
  )
}

function AboutDialog() {
  return (
    <div className="absolute inset-0 z-[10000] flex items-center justify-center bg-black/30" onPointerDown={() => os.popup(null)}>
      <div className="pip-window w-72" onPointerDown={(e) => e.stopPropagation()}>
        <div className="pip-titlebar flex h-6 items-center px-2 text-[12px] font-bold">About PIP OS</div>
        <div className="flex gap-3 p-3 text-[12px]">
          <img src={ICONS.pipBig()} alt="" className="pixelated h-16 w-12" />
          <div>
            <b>PIP OS 1.0</b>
            <p className="mt-1">A tiny desktop living inside a CRT. Built with React, rendered over a Three.js scene baked in Blender.</p>
            <p className="mt-1 text-[10px] text-[#6a6070]">Memory: 640K (should be enough for anybody).</p>
          </div>
        </div>
        <div className="flex justify-end p-2 pt-0"><button className="pip-btn px-4" autoFocus onClick={() => os.popup(null)}>OK</button></div>
      </div>
    </div>
  )
}

// ------------------------------------------------------------------ desktop
export default function Desktop() {
  const view = useStore((s) => s.view)
  const wins = useOs((s) => s.wins)
  const focus = useOs((s) => s.focus)
  const popup = useOs((s) => s.popup)
  const wallpaper = useOs((s) => s.wallpaper)
  const outer = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  const scale = useRef({ x: 1, y: 1 })
  const booted = useRef(false)
  const visible = view === 'screen'

  // follow the projected CRT glass without React re-renders
  useEffect(
    () =>
      onScreenRect((r) => {
        const o = outer.current, i = inner.current
        if (!o || !i || r.w <= 0) return
        o.style.transform = `translate(${r.x}px, ${r.y}px)`
        o.style.width = `${r.w}px`
        o.style.height = `${r.h}px`
        scale.current = { x: r.w / DESK_W, y: r.h / DESK_H }
        i.style.transform = `scale(${scale.current.x}, ${scale.current.y})`
      }),
    [],
  )

  useEffect(() => {
    if (visible && !booted.current) {
      booted.current = true
      sfx.startup()
    }
    if (!visible) os.reset()
  }, [visible])

  const onDesktopDown = (e: RPointerEvent) => {
    if (e.button === 0) {
      os.selectIcon(null)
      os.popup(null)
    }
  }
  const onContext = (e: RMouseEvent) => {
    e.preventDefault()
    const rect = inner.current!.getBoundingClientRect()
    os.popup({ kind: 'context', x: (e.clientX - rect.left) / scale.current.x, y: (e.clientY - rect.top) / scale.current.y })
  }

  return (
    <div
      ref={outer}
      className="pip-crt fixed top-0 left-0 z-[5] overflow-hidden"
      style={{ opacity: visible ? 1 : 0, visibility: visible ? 'visible' : 'hidden', transition: 'opacity 250ms' }}
      aria-hidden={!visible}
      onContextMenu={(e) => e.preventDefault()}
    >
      <ScaleContext.Provider value={scale}>
        <div ref={inner} className="pip-os relative origin-top-left" style={{ width: DESK_W, height: DESK_H }}>
          <div className={`pip-wallpaper pip-wall-${wallpaper} absolute inset-0`} onPointerDown={onDesktopDown} onContextMenu={onContext}>
            <img src={ICONS.pipBig()} alt="" className="pixelated pointer-events-none absolute right-10 bottom-16 h-24 w-[72px] opacity-25" />
            <div className="pointer-events-none absolute right-8 bottom-12 text-[11px] font-bold tracking-[0.3em] text-white/30">PIP OS</div>
          </div>
          {APP_ORDER.map((id) => <DesktopIcon key={id} id={id} scale={scale} />)}

          {wins.map((w) => (
            <Window key={w.id} win={w} title={APPS[w.id].title} icon={ICONS[w.id]()}>
              {w.id === 'browser' ? <Browser /> : w.id === 'notepad' ? <Notepad /> : <MusicPlayer />}
            </Window>
          ))}

          {popup === 'start' && <StartMenu />}
          {popup === 'volume' && <VolumePopup />}
          {popup === 'clock' && <ClockPopup />}
          {popup === 'about' && <AboutDialog />}
          {popup && typeof popup === 'object' && <ContextMenu x={popup.x} y={popup.y} />}

          <div className="pip-taskbar absolute right-0 bottom-0 left-0 z-[9998] flex h-[30px] items-center gap-1 px-1" onPointerDown={(e) => e.stopPropagation()}>
            <button
              className={`pip-btn flex h-6 items-center gap-1 px-2 font-bold ${popup === 'start' ? 'pip-btn-on' : ''}`}
              onClick={() => os.togglePopup('start')}
            >
              <img src={ICONS.pip()} alt="" className="pixelated h-5 w-4" /> Start
            </button>
            <div className="mx-1 h-5 w-px bg-[#9a8f78]" />
            <div className="flex min-w-0 flex-1 gap-1">
              {wins.map((w) => (
                <button
                  key={w.id}
                  className={`pip-btn flex h-6 max-w-[130px] min-w-0 items-center gap-1 px-1.5 ${focus === w.id && !w.min ? 'pip-btn-on' : ''}`}
                  onClick={() => os.taskbar(w.id)}
                >
                  <img src={ICONS[w.id]()} alt="" className="pixelated h-4 w-4" />
                  <span className="truncate text-[11px]">{APPS[w.id].title}</span>
                </button>
              ))}
            </div>
            <Tray />
          </div>
        </div>
      </ScaleContext.Provider>
      <div className="pip-scanlines pointer-events-none absolute inset-0 z-10" />
    </div>
  )
}
