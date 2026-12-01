import { useEffect, useRef, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'

// Notes persist in localStorage, so they survive reloads.
const KEY = 'pipos.notes.v1'
const DEFAULT_NAME = 'readme.txt'
const DEFAULT_TEXT = `Welcome to PIP OS Notepad!

- Type anything. Ctrl+S saves, Ctrl+N starts a new note.
- File > Open lists every note saved in this browser.
- File > Download saves a real .txt file to your computer.
- File > Upload opens a .txt from your computer.

Have fun!
`

type Notes = Record<string, string>
const load = (): Notes => {
  try {
    const n = JSON.parse(localStorage.getItem(KEY) || 'null')
    if (n && typeof n === 'object') return n
  } catch { /* corrupted storage: start fresh */ }
  return { [DEFAULT_NAME]: DEFAULT_TEXT }
}
const persist = (n: Notes) => localStorage.setItem(KEY, JSON.stringify(n))

type Dialog = null | { kind: 'open' } | { kind: 'saveAs'; name: string } | { kind: 'confirm'; then: () => void }

export function Notepad() {
  const [notes, setNotes] = useState<Notes>(load)
  const [name, setName] = useState<string | null>(DEFAULT_NAME)
  const [text, setText] = useState(() => load()[DEFAULT_NAME] ?? '')
  const [dirty, setDirty] = useState(false)
  const [wrap, setWrap] = useState(true)
  const [font, setFont] = useState(13)
  const [menu, setMenu] = useState<null | 'file' | 'edit' | 'view'>(null)
  const [dialog, setDialog] = useState<Dialog>(null)
  const [caret, setCaret] = useState({ ln: 1, col: 1 })
  const [toast, setToast] = useState('')
  const [findOpen, setFindOpen] = useState(false)
  const [query, setQuery] = useState('')
  const findInput = useRef<HTMLInputElement>(null)
  const ta = useRef<HTMLTextAreaElement>(null)
  const upload = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => setToast(''), 1600)
    return () => clearTimeout(id)
  }, [toast])

  const saveAs = (n: string) => {
    const clean = n.trim().replace(/[\\/:*?"<>|]/g, '_') || 'untitled.txt'
    const file = /\.\w+$/.test(clean) ? clean : `${clean}.txt`
    const next = { ...notes, [file]: text }
    setNotes(next); persist(next); setName(file); setDirty(false); setToast(`Saved ${file}`)
  }
  const save = () => (name ? saveAs(name) : setDialog({ kind: 'saveAs', name: 'untitled.txt' }))
  const guard = (then: () => void) => (dirty ? setDialog({ kind: 'confirm', then }) : then())
  const newNote = () => guard(() => { setName(null); setText(''); setDirty(false); ta.current?.focus() })
  const open = (n: string) => { setName(n); setText(notes[n] ?? ''); setDirty(false); setDialog(null) }
  const remove = (n: string) => {
    const next = { ...notes }
    delete next[n]
    setNotes(next); persist(next)
    if (n === name) { setName(null); setDirty(true) }
  }
  const download = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }))
    a.download = name ?? 'untitled.txt'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  const insertAtCaret = (s: string) => {
    const el = ta.current
    if (!el) return
    const { selectionStart: a, selectionEnd: b } = el
    const v = text.slice(0, a) + s + text.slice(b)
    setText(v); setDirty(true)
    requestAnimationFrame(() => { el.focus(); el.selectionStart = el.selectionEnd = a + s.length })
  }
  const updateCaret = () => {
    const el = ta.current
    if (!el) return
    const before = el.value.slice(0, el.selectionStart).split('\n')
    setCaret({ ln: before.length, col: before[before.length - 1].length + 1 })
  }

  const item = (label: string, fn: () => void, hint?: string) => (
    <button
      key={label}
      className="pip-menuitem"
      onClick={() => { setMenu(null); fn() }}
    >
      <span>{label}</span>
      {hint && <span className="text-[10px] opacity-60">{hint}</span>}
    </button>
  )
  const MENUS: Record<'file' | 'edit' | 'view', ReactNode[]> = {
    file: [
      item('New', newNote, 'Ctrl+N'),
      item('Open…', () => guard(() => setDialog({ kind: 'open' }))),
      item('Save', save, 'Ctrl+S'),
      item('Save as…', () => setDialog({ kind: 'saveAs', name: name ?? 'untitled.txt' })),
      item('Download .txt', download),
      item('Upload .txt…', () => upload.current?.click()),
    ],
    edit: [
      item('Select all', () => { ta.current?.focus(); ta.current?.select() }, 'Ctrl+A'),
      item('Insert time/date', () => insertAtCaret(new Date().toLocaleString())),
      item('Find…', () => openFind(), 'Ctrl+F'),
      item('Clear', () => { setText(''); setDirty(true) }),
    ],
    view: [
      item(`${wrap ? '✓ ' : ''}Word wrap`, () => setWrap((w) => !w)),
      item('Bigger text', () => setFont((f) => Math.min(24, f + 1))),
      item('Smaller text', () => setFont((f) => Math.max(9, f - 1))),
    ],
  }

  function openFind() {
    const el = ta.current
    const picked = el && el.selectionEnd > el.selectionStart ? el.value.slice(el.selectionStart, el.selectionEnd) : null
    // render the find bar synchronously so the very next keystroke lands in it, not in the note
    flushSync(() => {
      setFindOpen(true)
      if (picked) setQuery(picked)
    })
    findInput.current?.focus()
    findInput.current?.select()
  }
  function findNext() {
    const el = ta.current
    if (!el || !query) return
    const hay = text.toLowerCase(), needle = query.toLowerCase()
    let i = hay.indexOf(needle, el.selectionEnd)
    if (i < 0) i = hay.indexOf(needle) // wrap around
    if (i < 0) { setToast('Not found'); return }
    el.focus()
    el.setSelectionRange(i, i + query.length)
    updateCaret()
    findInput.current?.focus()
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-[#d8ccb0]" onClick={() => menu && setMenu(null)}>
      <nav className="relative flex shrink-0 gap-0.5 border-b border-[#9a8f78] px-1 text-[12px]">
        {(['file', 'edit', 'view'] as const).map((m) => (
          <div key={m} className="relative">
            <button
              className={`pip-menubtn ${menu === m ? 'pip-menubtn-on' : ''}`}
              onClick={(e) => { e.stopPropagation(); setMenu(menu === m ? null : m) }}
            >
              {m[0].toUpperCase() + m.slice(1)}
            </button>
            {menu === m && <div className="pip-dropdown absolute top-full left-0 z-20" onClick={(e) => e.stopPropagation()}>{MENUS[m]}</div>}
          </div>
        ))}
      </nav>
      {findOpen && (
        <form className="flex shrink-0 items-center gap-1 border-b border-[#9a8f78] px-1 py-0.5 text-[11px]" onSubmit={(e) => { e.preventDefault(); findNext() }}>
          <span>Find:</span>
          <input ref={findInput} className="pip-input min-w-0 flex-1" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Find text"
            onKeyDown={(e) => e.key === 'Escape' && (e.stopPropagation(), setFindOpen(false), ta.current?.focus())} />
          <button className="pip-btn px-2" type="submit">Next</button>
          <button className="pip-btn w-6" type="button" aria-label="Close find" onClick={() => setFindOpen(false)}>×</button>
        </form>
      )}
      <textarea
        ref={ta}
        className="pip-textarea min-h-0 flex-1"
        style={{ fontSize: font, whiteSpace: wrap ? 'pre-wrap' : 'pre', overflowX: wrap ? 'hidden' : 'auto' }}
        value={text}
        spellCheck={false}
        aria-label="Note text"
        onChange={(e) => { setText(e.target.value); setDirty(true); updateCaret() }}
        onKeyUp={updateCaret}
        onClick={updateCaret}
        onKeyDown={(e) => {
          if (e.ctrlKey || e.metaKey) {
            if (e.key === 's') { e.preventDefault(); save() }
            if (e.key === 'n') { e.preventDefault(); newNote() }
            if (e.key === 'f') { e.preventDefault(); openFind() }
          }
          if (e.key === 'Tab') { e.preventDefault(); insertAtCaret('  ') }
        }}
      />
      <footer className="flex shrink-0 gap-3 border-t border-[#9a8f78] px-2 py-0.5 text-[10px] text-[#4a4a5a]">
        <span className="flex-1 truncate">{(name ?? 'untitled') + (dirty ? ' *' : '')}</span>
        <span>{toast}</span>
        <span>Ln {caret.ln}, Col {caret.col}</span>
        <span>{text.length} chars</span>
      </footer>
      <input
        ref={upload}
        type="file"
        accept=".txt,.md,text/plain"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0]
          if (f) { setText(await f.text()); setName(f.name); setDirty(true) }
          e.target.value = ''
        }}
      />

      {dialog && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/30" onClick={() => setDialog(null)}>
          <div className="pip-dialog w-64" onClick={(e) => e.stopPropagation()}>
            {dialog.kind === 'open' && (
              <>
                <div className="pip-dialog-title">Open note</div>
                <ul className="max-h-40 overflow-auto bg-white p-1 text-[12px]">
                  {Object.keys(notes).length === 0 && <li className="p-1 text-[#6a6a8a]">No saved notes yet.</li>}
                  {Object.keys(notes).sort().map((n) => (
                    <li key={n} className="flex items-center gap-1 hover:bg-[#e8e0ff]">
                      <button className="flex-1 truncate p-1 text-left" onClick={() => open(n)}>📄 {n}</button>
                      <button className="px-1 text-[#a03040]" aria-label={`Delete ${n}`} onClick={() => remove(n)}>✕</button>
                    </li>
                  ))}
                </ul>
                <div className="mt-2 flex justify-end"><button className="pip-btn px-3" onClick={() => setDialog(null)}>Cancel</button></div>
              </>
            )}
            {dialog.kind === 'saveAs' && (
              <form onSubmit={(e) => { e.preventDefault(); saveAs(dialog.name); setDialog(null) }}>
                <div className="pip-dialog-title">Save as</div>
                <input
                  autoFocus
                  className="pip-input w-full"
                  value={dialog.name}
                  aria-label="File name"
                  onChange={(e) => setDialog({ kind: 'saveAs', name: e.target.value })}
                />
                <div className="mt-2 flex justify-end gap-1">
                  <button type="button" className="pip-btn px-3" onClick={() => setDialog(null)}>Cancel</button>
                  <button type="submit" className="pip-btn px-3">Save</button>
                </div>
              </form>
            )}
            {dialog.kind === 'confirm' && (
              <>
                <div className="pip-dialog-title">Unsaved changes</div>
                <p className="text-[12px]">Discard changes to {name ?? 'untitled'}?</p>
                <div className="mt-2 flex justify-end gap-1">
                  <button className="pip-btn px-3" onClick={() => setDialog(null)}>Cancel</button>
                  <button className="pip-btn px-3" onClick={() => { const t = dialog.then; setDialog(null); setDirty(false); t() }}>Discard</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
