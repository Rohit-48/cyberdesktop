// Pip Browser: tabs, history per tab, bookmarks bar, built-in pip:// pages and real web pages in iframes.
import { useRef, useState, type KeyboardEvent } from 'react'
import { flushSync } from 'react-dom'
import { PROJECTS } from '../../game/content'
import { PipPage, slug } from './pipPages'

const HOME = 'pip://home'

const BOOKMARKS: { label: string; url: string }[] = [
  { label: 'Home', url: HOME },
  { label: 'About', url: 'pip://about' },
  { label: 'Projects', url: 'pip://projects' },
  { label: 'Blog', url: 'pip://blog' },
  { label: 'yeet/ui', url: 'https://yeet-ui.vercel.app' },
  { label: 'Kanso UI', url: 'https://konsa.rohitxyz.me' },
  { label: 'Contact', url: 'pip://contact' },
]

/** Typed text -> URL: pip:// pages, full URLs, bare domains, otherwise a Wikipedia search. */
export function normalizeUrl(raw: string): string {
  const s = raw.trim()
  if (!s) return HOME
  if (/^pip:\/\//i.test(s)) return s.toLowerCase()
  if (/^https?:\/\//i.test(s)) return s
  if (/^[\w-]+(\.[\w-]+)+(:\d+)?(\/\S*)?$/.test(s)) return `https://${s}`
  return `https://en.m.wikipedia.org/w/index.php?search=${encodeURIComponent(s)}`
}

function titleOf(url: string) {
  if (url.startsWith('pip://')) {
    const p = url.slice(6)
    if (p.startsWith('projects/')) return PROJECTS.find((x) => slug(x) === p.slice(9))?.title ?? 'Projects'
    return p ? p[0].toUpperCase() + p.slice(1) : 'Home'
  }
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

type Tab = { id: number; hist: string[]; idx: number; reload: number; loading: boolean }
let nextId = 1
const newTab = (url = HOME): Tab => ({ id: nextId++, hist: [url], idx: 0, reload: 0, loading: !url.startsWith('pip://') })

export function Browser() {
  const [tabs, setTabs] = useState<Tab[]>(() => [newTab()])
  const [activeId, setActiveId] = useState(tabs[0].id)
  const active = tabs.find((t) => t.id === activeId) ?? tabs[0]
  const url = active.hist[active.idx]
  const [input, setInput] = useState(url)
  const [editing, setEditing] = useState(false)
  const address = useRef<HTMLInputElement>(null)
  const internal = url.startsWith('pip://')

  const update = (id: number, fn: (t: Tab) => Tab) => setTabs((ts) => ts.map((t) => (t.id === id ? fn(t) : t)))
  const go = (raw: string, id = active.id) => {
    const u = normalizeUrl(raw)
    update(id, (t) => ({ ...t, hist: [...t.hist.slice(0, t.idx + 1), u], idx: t.idx + 1, loading: !u.startsWith('pip://') }))
    setEditing(false)
    setInput(u)
  }
  const step = (d: number) =>
    update(active.id, (t) => {
      const idx = Math.max(0, Math.min(t.hist.length - 1, t.idx + d))
      setInput(t.hist[idx])
      return { ...t, idx, loading: !t.hist[idx].startsWith('pip://') }
    })
  const openTab = (u = HOME) => {
    const t = newTab(normalizeUrl(u))
    flushSync(() => {
      setTabs((ts) => [...ts, t])
      setActiveId(t.id)
      setInput(t.hist[0])
    })
    address.current?.focus() // focus now, so typing right after Ctrl+T / "+" goes into the address bar
  }
  const closeTab = (id: number) => {
    setTabs((ts) => {
      if (ts.length === 1) {
        const t = newTab()
        setActiveId(t.id)
        setInput(HOME)
        return [t]
      }
      const i = ts.findIndex((t) => t.id === id)
      const rest = ts.filter((t) => t.id !== id)
      if (id === activeId) {
        const next = rest[Math.max(0, i - 1)]
        setActiveId(next.id)
        setInput(next.hist[next.idx])
      }
      return rest
    })
  }
  const select = (t: Tab) => {
    setActiveId(t.id)
    setInput(t.hist[t.idx])
    setEditing(false)
  }
  const onKey = (e: KeyboardEvent) => {
    if (!(e.ctrlKey || e.metaKey)) return
    if (e.key === 't') { e.preventDefault(); openTab() }
    if (e.key === 'w') { e.preventDefault(); closeTab(active.id) }
    if (e.key === 'l') { e.preventDefault(); address.current?.select() }
    if (e.key === 'r') { e.preventDefault(); update(active.id, (t) => ({ ...t, reload: t.reload + 1, loading: !internal })) }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-[#d8ccb0]" onKeyDown={onKey}>
      {/* tabs */}
      <div className="flex shrink-0 items-end gap-0.5 px-1 pt-1" role="tablist">
        {tabs.map((t) => {
          const u = t.hist[t.idx]
          const on = t.id === active.id
          return (
            <div key={t.id} role="tab" aria-selected={on} className={`pip-tab ${on ? 'pip-tab-on' : ''}`} onClick={() => select(t)}>
              <span className="min-w-0 flex-1 truncate">{t.loading ? '⏳ ' : ''}{titleOf(u)}</span>
              <button
                className="px-0.5 text-[11px] opacity-60 hover:opacity-100"
                aria-label="Close tab"
                onClick={(e) => { e.stopPropagation(); closeTab(t.id) }}
              >×</button>
            </div>
          )
        })}
        <button className="pip-btn mb-0.5 w-6" aria-label="New tab" title="New tab (Ctrl+T)" onClick={() => openTab()}>+</button>
      </div>

      {/* toolbar */}
      <form
        className="flex shrink-0 items-center gap-1 border-y border-[#9a8f78] bg-[#e4dac2] p-1"
        onSubmit={(e) => { e.preventDefault(); go(input) }}
      >
        <button type="button" className="pip-btn w-7" disabled={active.idx === 0} onClick={() => step(-1)} aria-label="Back" title="Back">◀</button>
        <button type="button" className="pip-btn w-7" disabled={active.idx === active.hist.length - 1} onClick={() => step(1)} aria-label="Forward" title="Forward">▶</button>
        <button
          type="button" className="pip-btn w-7" aria-label="Reload" title="Reload (Ctrl+R)"
          onClick={() => update(active.id, (t) => ({ ...t, reload: t.reload + 1, loading: !internal }))}
        >⟳</button>
        <button type="button" className="pip-btn w-7" onClick={() => go(HOME)} aria-label="Home" title="Home">⌂</button>
        <input
          ref={address}
          className="pip-input min-w-0 flex-1"
          value={editing ? input : url}
          onChange={(e) => { setEditing(true); setInput(e.target.value) }}
          onFocus={(e) => { setEditing(true); setInput(url); requestAnimationFrame(() => e.target.select()) }}
          onBlur={() => setEditing(false)}
          aria-label="Address"
          spellCheck={false}
        />
        <button type="submit" className="pip-btn px-2">Go</button>
        <button
          type="button" className="pip-btn w-7" disabled={internal} title="Open in a real browser tab" aria-label="Open in new browser tab"
          onClick={() => window.open(url, '_blank', 'noopener,noreferrer')}
        >↗</button>
      </form>

      {/* bookmarks bar */}
      <div className="flex shrink-0 gap-1 overflow-hidden border-b border-[#9a8f78] px-1 py-0.5 text-[11px]">
        {BOOKMARKS.map((b) => (
          <button key={b.url} className="pip-bm" onClick={() => go(b.url)}>☆ {b.label}</button>
        ))}
      </div>

      {!internal && (
        <div className="shrink-0 bg-[#fff4c0] px-2 py-0.5 text-[10px] text-[#5a4a2a]">
          Some sites refuse to be shown inside other pages. If this stays blank, use ↗ to open it in a real tab.
        </div>
      )}

      {/* pages: every tab stays mounted so switching tabs keeps its page */}
      <div className="relative min-h-0 flex-1 bg-white">
        {tabs.map((t) => {
          const u = t.hist[t.idx]
          const on = t.id === active.id
          return (
            <div key={t.id} className="absolute inset-0 overflow-auto" style={{ display: on ? 'block' : 'none' }}>
              {u.startsWith('pip://') ? (
                <PipPage key={u + t.reload} url={u} go={(x) => go(x, t.id)} />
              ) : (
                <iframe
                  key={u + t.reload}
                  src={u}
                  title={`Tab: ${titleOf(u)}`}
                  className="h-full w-full border-0"
                  sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
                  referrerPolicy="no-referrer"
                  onLoad={() => update(t.id, (x) => ({ ...x, loading: false }))}
                />
              )}
            </div>
          )
        })}
        {active.loading && <div className="pip-loading absolute top-0 left-0 z-10 h-1 w-full" />}
      </div>
      <div className="shrink-0 truncate border-t border-[#9a8f78] px-2 py-0.5 text-[10px] text-[#4a4a5a]">
        {active.loading ? `Connecting to ${titleOf(url)}…` : internal ? 'Local page' : 'Done'} · {tabs.length} tab{tabs.length > 1 ? 's' : ''}
      </div>
    </div>
  )
}
