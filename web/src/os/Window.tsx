import { createContext, useContext, useRef, type PointerEvent as RPointerEvent, type ReactNode } from 'react'
import { sfx } from '../audio/sfx'
import { DESK_H, DESK_W, TASKBAR_H, os, useOs, type Win } from './osStore'

/** CSS scale of the 640x560 desktop on screen; pointer deltas are divided by it. */
export const ScaleContext = createContext<{ current: { x: number; y: number } }>({ current: { x: 1, y: 1 } })

const MIN_W = 260
const MIN_H = 180

type Drag = { mode: 'move' | 'size'; px: number; py: number; x: number; y: number; w: number; h: number }

export function Window({ win, title, icon, children }: { win: Win; title: string; icon: string; children: ReactNode }) {
  const scale = useContext(ScaleContext)
  const focused = useOs((s) => s.focus === win.id)
  const drag = useRef<Drag | null>(null)

  const begin = (mode: Drag['mode']) => (e: RPointerEvent) => {
    if (e.button !== 0 || (win.max && mode === 'size')) return
    e.preventDefault()
    e.stopPropagation()
    os.focus(win.id)
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    drag.current = { mode, px: e.clientX, py: e.clientY, x: win.x, y: win.y, w: win.w, h: win.h }
  }
  const move = (e: RPointerEvent) => {
    const d = drag.current
    if (!d) return
    const dx = (e.clientX - d.px) / scale.current.x
    const dy = (e.clientY - d.py) / scale.current.y
    if (d.mode === 'move') {
      if (win.max) return // maximised windows stay put (double-click the title bar to restore)
      os.setRect(win.id, {
        x: Math.round(Math.min(DESK_W - 60, Math.max(60 - d.w, d.x + dx))),
        y: Math.round(Math.min(DESK_H - TASKBAR_H - 24, Math.max(0, d.y + dy))),
      })
    } else {
      os.setRect(win.id, {
        w: Math.round(Math.min(DESK_W - d.x, Math.max(MIN_W, d.w + dx))),
        h: Math.round(Math.min(DESK_H - TASKBAR_H - d.y, Math.max(MIN_H, d.h + dy))),
      })
    }
  }
  const end = () => {
    drag.current = null
  }

  const rect = win.max
    ? { left: 0, top: 0, width: DESK_W, height: DESK_H - TASKBAR_H }
    : { left: win.x, top: win.y, width: win.w, height: win.h }
  const hidden = win.min || win.opening

  return (
    <section
      role="dialog"
      aria-label={title}
      className={`pip-window absolute flex flex-col ${focused ? 'pip-window-focus' : ''}`}
      style={{
        ...rect,
        zIndex: win.z,
        opacity: hidden ? 0 : 1,
        transform: hidden ? 'scale(0.92) translateY(14px)' : 'none',
        pointerEvents: win.min ? 'none' : 'auto',
        visibility: win.min ? 'hidden' : 'visible',
        transition: drag.current ? 'none' : 'opacity 140ms ease-out, transform 140ms ease-out, visibility 140ms',
      }}
      onPointerDownCapture={() => {
        os.focus(win.id)
        if (os.get().popup) os.popup(null)
      }}
    >
      <header
        className={`pip-titlebar flex h-6 shrink-0 touch-none items-center gap-1.5 px-1 select-none ${focused ? '' : 'pip-titlebar-idle'}`}
        onPointerDown={begin('move')}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
        onDoubleClick={() => os.toggleMax(win.id)}
      >
        <img src={icon} alt="" className="pixelated h-4 w-4" draggable={false} />
        <span className="flex-1 truncate text-[12px] font-bold">{title}</span>
        {(
          [
            ['Minimise', '_', () => os.minimize(win.id)],
            [win.max ? 'Restore' : 'Maximise', win.max ? '❐' : '□', () => os.toggleMax(win.id)],
            ['Close', '×', () => { sfx.close(); os.close(win.id) }],
          ] as const
        ).map(([label, glyph, fn]) => (
          <button key={label} className="pip-tbtn" aria-label={label} title={label} onPointerDown={(e) => e.stopPropagation()} onClick={fn}>
            {glyph}
          </button>
        ))}
      </header>
      <div className="relative flex min-h-0 flex-1 flex-col">{children}</div>
      {!win.max && (
        <div
          className="pip-resize absolute right-0 bottom-0 h-4 w-4 cursor-nwse-resize touch-none"
          onPointerDown={begin('size')}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
        />
      )}
    </section>
  )
}
