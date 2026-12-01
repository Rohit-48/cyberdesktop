// Built-in pip:// pages for the Pip Browser (web-1.0 flavoured portfolio):
//   pip://home  pip://about  pip://projects  pip://projects/<slug>  pip://blog  pip://contact
import { useState, type ReactNode } from 'react'
import { BLOG, LINKS, NO_FRAME, PROFILE, PROJECTS, TOOLBOX, type Project } from '../../game/content'
import { ICONS } from '../icons'

export const slug = (p: Project) => p.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const openReal = (url: string) => window.open(url, '_blank', 'noopener,noreferrer')
/** Open inside the Pip Browser when the site allows it, otherwise in a real tab. */
const follow = (url: string, go: (u: string) => void) =>
  NO_FRAME.test(url) || url.startsWith('mailto:') ? openReal(url) : go(url)
const FEATURED = PROJECTS.filter((p) => p.featured)

type Go = (u: string) => void

function Page({ title, children, go, back = 'pip://home' }: { title: string; children: ReactNode; go: Go; back?: string }) {
  return (
    <div className="pip-web min-h-full p-4">
      <div className="mb-3 flex items-center gap-2 border-b-2 border-dotted border-[#6a4ac0] pb-2">
        <img src={ICONS.pip()} alt="" className="pixelated h-8 w-6" />
        <h1 className="text-xl font-bold text-[#2e1a6a]">{title}</h1>
        <button className="pip-link ml-auto text-xs" onClick={() => go(back)}>{back === 'pip://home' ? 'home' : 'back'}</button>
      </div>
      {children}
    </div>
  )
}

const Chips = ({ items }: { items: string[] }) => (
  <div className="mt-1 flex flex-wrap gap-1">{items.map((s) => <span key={s} className="pip-chip">{s}</span>)}</div>
)

const Status = ({ p }: { p: Project }) => (
  <span className={`pip-status ${p.status === 'live' ? 'pip-status-live' : ''}`}>{p.status === 'live' ? '● live' : '◐ wip'} ’{String(p.year).slice(2)}</span>
)

function ProjectButtons({ p, go }: { p: Project; go: Go }) {
  return (
    <div className="mt-2 flex flex-wrap gap-1 font-[Tahoma,sans-serif] text-[11px]">
      {p.live && <button className="pip-btn px-2" onClick={() => go(p.live!)}>▶ Live demo</button>}
      {p.repo && <button className="pip-btn px-2" title="Opens in a real browser tab" onClick={() => openReal(p.repo!)}>GitHub ↗</button>}
      {p.live && <button className="pip-btn px-2" title="Opens in a real browser tab" onClick={() => openReal(p.live!)}>Full site ↗</button>}
    </div>
  )
}

function FeaturedCard({ p, go }: { p: Project; go: Go }) {
  return (
    <article className="pip-feature text-left">
      <div className="flex flex-wrap items-baseline gap-2">
        <span className="pip-badge">★ featured</span>
        <button className="pip-link text-base font-bold" onClick={() => go(`pip://projects/${slug(p)}`)}>{p.title}</button>
      </div>
      <p className="mt-1 text-[13px] leading-snug">{p.tagline}</p>
      <Chips items={p.stack} />
      <ProjectButtons p={p} go={go} />
    </article>
  )
}

function ContactButtons({ go }: { go: Go }) {
  return (
    <div className="flex flex-wrap justify-center gap-1 font-[Tahoma,sans-serif] text-[11px]">
      <button className="pip-btn px-2" onClick={() => openReal(`mailto:${PROFILE.email}`)}>✉ Email me</button>
      <button className="pip-btn px-2" onClick={() => go(PROFILE.call)}>☎ Book a call</button>
      <button className="pip-btn px-2" onClick={() => go(PROFILE.resume)}>📄 Résumé</button>
    </div>
  )
}

export function PipPage({ url, go }: { url: string; go: Go }) {
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<'all' | 'live' | 'wip'>('all')
  const path = url.replace(/\/$/, '')

  // ------------------------------------------------------------------ home
  if (path === 'pip://home')
    return (
      <div className="pip-web min-h-full p-4 text-center">
        <img src={ICONS.pipBig()} alt="Pip" className="pixelated mx-auto h-16 w-12" />
        <h1 className="mt-1 text-2xl font-bold text-[#2e1a6a]">hey there, i&apos;m {PROFILE.name}</h1>
        <p className="text-[11px] text-[#5a4a7a]">{PROFILE.pronunciation}</p>
        <p className="mt-1 text-[12px] text-[#2e1a6a]">{PROFILE.roles.join(' · ')}</p>
        {PROFILE.openToWork && <p className="mt-1"><span className="pip-status pip-status-live">● open to work · {PROFILE.location}</span></p>}
        <p className="mx-auto mt-2 max-w-md text-[13px] leading-snug">{PROFILE.bio}</p>
        <div className="mt-2"><ContactButtons go={go} /></div>

        <h2 className="pip-h2 mt-4">★ Featured projects ★</h2>
        <div className="mx-auto mt-2 grid max-w-lg gap-2 sm:grid-cols-2">
          {FEATURED.map((p) => <FeaturedCard key={p.title} p={p} go={go} />)}
        </div>
        <button className="pip-link mt-2 text-xs" onClick={() => go('pip://projects')}>all {PROJECTS.length} projects →</button>

        <h2 className="pip-h2 mt-4">Latest from the blog</h2>
        <button className="pip-card mx-auto mt-2 block max-w-md text-left" onClick={() => go(BLOG[0].url)}>
          <span className="block text-[10px] text-[#6a6a8a]">{BLOG[0].date}</span>
          <span className="pip-link block font-bold">{BLOG[0].title}</span>
        </button>

        <form className="mx-auto mt-4 flex max-w-sm gap-1" onSubmit={(e) => { e.preventDefault(); if (q.trim()) go(q) }}>
          <input className="pip-input flex-1" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search Wikipedia or type a URL…" aria-label="Search" />
          <button className="pip-btn" type="submit">Go</button>
        </form>
        <p className="mt-3 text-[10px] text-[#6a6a8a]">
          {PROFILE.mottos.join(' ✦ ')}
          <br />Best viewed on a 14&quot; CRT · You are visitor #{String(1337 + new Date().getDate()).padStart(6, '0')}
        </p>
      </div>
    )

  // ------------------------------------------------------------------ about
  if (path === 'pip://about')
    return (
      <Page title="About me" go={go}>
        <p className="text-[15px] font-bold text-[#2e1a6a]">
          {PROFILE.name} <span className="text-[11px] font-normal text-[#6a6a8a]">{PROFILE.pronunciation}</span>
        </p>
        <p className="text-[12px]">{PROFILE.roles.join(' · ')}</p>
        <p className="mt-2 text-sm leading-relaxed">{PROFILE.bio}</p>
        <table className="mt-2 text-[12px]">
          <tbody>
            <tr><td className="pr-3 font-bold text-[#2e1a6a]">based in</td><td>{PROFILE.location}</td></tr>
            <tr><td className="pr-3 font-bold text-[#2e1a6a]">est.</td><td>{PROFILE.since}</td></tr>
            <tr><td className="pr-3 font-bold text-[#2e1a6a]">status</td><td>{PROFILE.openToWork ? 'open to work' : 'busy building'}</td></tr>
            <tr><td className="pr-3 font-bold text-[#2e1a6a]">website</td><td><button className="pip-link" onClick={() => go(PROFILE.website)}>rohitvince.in</button></td></tr>
          </tbody>
        </table>
        <h2 className="pip-h2 mt-3">Toolbox</h2>
        <Chips items={TOOLBOX} />
        <div className="mt-3"><ContactButtons go={go} /></div>
      </Page>
    )

  // ------------------------------------------------------------------ projects
  if (path === 'pip://projects') {
    const rest = PROJECTS.filter((p) => !p.featured && (filter === 'all' || p.status === filter))
    return (
      <Page title="Projects" go={go}>
        <p className="mb-2 text-[12px] italic">Things I&apos;ve built, broken, and rebuilt better.</p>
        <div className="space-y-2">
          {FEATURED.map((p) => <FeaturedCard key={p.title} p={p} go={go} />)}
        </div>
        <div className="mt-4 flex items-center gap-1 font-[Tahoma,sans-serif] text-[11px]">
          <span className="pip-h2 mr-2">More</span>
          {(['all', 'live', 'wip'] as const).map((f) => (
            <button key={f} className={`pip-btn px-2 ${filter === f ? 'pip-btn-on' : ''}`} onClick={() => setFilter(f)}>
              {f === 'all' ? 'all' : f === 'live' ? 'shipped' : 'cooking'}
            </button>
          ))}
        </div>
        <ul className="mt-2 grid gap-2 sm:grid-cols-2">
          {rest.map((p) => (
            <li key={p.title} className="pip-card">
              <div className="flex items-baseline justify-between gap-2">
                <button className="pip-link text-left font-bold" onClick={() => go(`pip://projects/${slug(p)}`)}>{p.title}</button>
                <Status p={p} />
              </div>
              <div className="text-xs">{p.tagline}</div>
              <Chips items={p.stack} />
            </li>
          ))}
        </ul>
      </Page>
    )
  }

  const detail = path.startsWith('pip://projects/') && PROJECTS.find((p) => slug(p) === path.slice('pip://projects/'.length))
  if (detail)
    return (
      <Page title={detail.title} go={go} back="pip://projects">
        <div className="flex flex-wrap gap-2">
          {detail.featured && <span className="pip-badge">★ featured</span>}
          <Status p={detail} />
        </div>
        <p className="mt-2 text-[15px] font-bold leading-snug text-[#2e1a6a]">{detail.tagline}</p>
        <p className="mt-2 text-sm leading-relaxed">{detail.description}</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-[13px]">
          {detail.highlights.map((h) => <li key={h}>{h}</li>)}
        </ul>
        <div className="mt-3 text-xs font-bold text-[#2e1a6a]">Built with</div>
        <Chips items={detail.stack} />
        <ProjectButtons p={detail} go={go} />
      </Page>
    )

  // ------------------------------------------------------------------ blog
  if (path === 'pip://blog')
    return (
      <Page title="Blog" go={go}>
        <p className="mb-2 text-[12px] italic">Notes from things I&apos;m building, breaking, and learning.</p>
        <ul className="space-y-2">
          {BLOG.map((b) => (
            <li key={b.url}>
              <button className="pip-card block w-full text-left" onClick={() => go(b.url)}>
                <span className="block text-[10px] text-[#6a6a8a]">{b.date}</span>
                <span className="pip-link block font-bold">{b.title}</span>
                <span className="block text-xs">{b.summary}</span>
                <span className="mt-1 block text-[10px] text-[#6a4ac0]">{b.tags.map((t) => `#${t}`).join(' ')}</span>
              </button>
            </li>
          ))}
        </ul>
      </Page>
    )

  // ------------------------------------------------------------------ contact
  if (path === 'pip://contact')
    return (
      <Page title="Say hi" go={go}>
        <p className="mb-2 text-[12px] italic">Collab, chat, or just lurk. Pick your platform.</p>
        <table className="text-sm">
          <tbody>
            <tr>
              <td className="py-0.5 pr-3 font-bold text-[#2e1a6a]">Email</td>
              <td><a className="pip-link" href={`mailto:${PROFILE.email}`}>{PROFILE.email}</a> <span className="text-[10px] text-[#6a6a8a]">fastest reply</span></td>
            </tr>
            <tr>
              <td className="py-0.5 pr-3 font-bold text-[#2e1a6a]">Book a call</td>
              <td><button className="pip-link" onClick={() => go(PROFILE.call)}>cal.com/rohitvince0</button> <span className="text-[10px] text-[#6a6a8a]">15 min, no pressure</span></td>
            </tr>
            <tr>
              <td className="py-0.5 pr-3 font-bold text-[#2e1a6a]">Résumé</td>
              <td><button className="pip-link" onClick={() => go(PROFILE.resume)}>uResume.pdf</button></td>
            </tr>
          </tbody>
        </table>
        <h2 className="pip-h2 mt-3">Elsewhere on the internet</h2>
        <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
          {LINKS.map((l) => (
            <button key={l.url} className="pip-bookmark text-left" onClick={() => follow(l.url, go)}>
              <span className="block font-bold">{l.label}{NO_FRAME.test(l.url) ? ' ↗' : ''}</span>
              <span className="block text-[10px] text-[#6a6a8a]">{l.note}</span>
            </button>
          ))}
        </div>
      </Page>
    )

  return (
    <Page title="404 - Page not found" go={go}>
      <p className="text-sm">There is no page at <code>{url}</code>. Pip looked everywhere.</p>
    </Page>
  )
}
