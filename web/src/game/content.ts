// EDIT ME - portfolio content shown in PIP OS (Pip Browser: pip://home, about, projects, blog, contact).
// Source: rohitvince.in (home, /projects, /blogs) + the yeet/ui and Kanso UI repos.

export const PROFILE = {
  name: 'Rohit',
  pronunciation: 'ROH-hit · /ˈroʊ-hɪt/',
  roles: ['web engineer', 'rust tinkerer', 'cs student', 'ui nerd', 'nixos enjoyer'],
  bio: 'Full-stack developer obsessed with web engineering, modern JS frameworks and backend systems. I build clean, scalable products with great DX, and a little bit of chaos.',
  location: 'India',
  since: 2004,
  openToWork: true,
  website: 'https://rohitvince.in',
  resume: 'https://rohitvince.in/documents/uResume.pdf',
  email: 'rohitmandavkar3477@gmail.com',
  call: 'https://cal.com/rohitvince0',
  mottos: ['build cool stuff', 'ship it', 'stay curious', 'rust & react', 'touch grass', 'nix btw'],
}

export const OWNER = PROFILE.name
export const TAGLINE = 'web engineer · rust tinkerer · ui nerd'

export const TOOLBOX = [
  'React', 'JavaScript', 'TypeScript', 'Rust', 'Nix', 'Next.js', 'CSS', 'Tailwind', 'C', 'Node', 'Express',
  'Hono.js', 'Python', 'Motion', 'Figma', 'Django', 'C++', 'Bun',
]

export type Project = {
  title: string
  tagline: string
  description: string
  highlights: string[]
  stack: string[]
  year: number
  status: 'live' | 'wip'
  /** live site: opens inside the Pip Browser (must allow being framed) */
  live?: string
  /** source: opens in a real browser tab (GitHub refuses to be framed) */
  repo?: string
  featured?: boolean
}

export const PROJECTS: Project[] = [
  // ------------------------------------------------------------------ featured
  {
    title: 'yeet/ui',
    tagline: 'Loud, GSAP-animated UI components for plain HTML.',
    description:
      'An in-house component library with loud colours, chunky ink borders, hard offset shadows and smooth GSAP motion. Plain HTML classes plus one yeet.init() call, so it drops into plain HTML, React, Vue, Astro or anything that renders HTML.',
    highlights: [
      '24 components, from buttons and modals to a working tape recorder, a POS receipt machine and a mechanical keyboard',
      'No build step: CSS classes, data-* attributes and one init call',
      'Every click, beep and printer buzz synthesised with the Web Audio API',
      'Five-page showcase with live demos, copy-paste code, API tables, design tokens, a theme remixer and ⌘K search',
      'Respects prefers-reduced-motion everywhere',
    ],
    stack: ['JavaScript', 'CSS', 'GSAP', 'Web Audio', 'Vite'],
    year: 2026,
    status: 'live',
    live: 'https://yeet-ui.vercel.app',
    repo: 'https://github.com/Rohit-48/Yeet-UI',
    featured: true,
  },
  {
    title: 'Kanso UI',
    tagline: 'Minimal, accessible React components you copy into your app and own.',
    description:
      'A set of minimal, accessible React components built with Tailwind CSS v4 and Radix, served in the shadcn registry format so you install them with the shadcn CLI and own the code.',
    highlights: [
      'Copy-in components: the source lives in your app, not in node_modules',
      'Accessible primitives built on Radix',
      'Docs page, sidebar, search entry and registry JSON generated from one metadata file',
      'Per-component demos plus larger block compositions',
    ],
    stack: ['TypeScript', 'React', 'Tailwind CSS v4', 'Radix', 'shadcn registry'],
    year: 2026,
    status: 'live',
    live: 'https://konsa.rohitxyz.me',
    repo: 'https://github.com/Rohit-48/Kanso',
    featured: true,
  },
  // ------------------------------------------------------------------ from rohitvince.in/projects
  {
    title: 'Cyberpunk Components Library',
    tagline: 'A library of cyberpunk-themed UI components.',
    description: 'A library of cyberpunk-themed UI components built with Next.js and TypeScript.',
    highlights: ['Themed, reusable React components', 'Next.js + Tailwind CSS'],
    stack: ['Next.js', 'TypeScript', 'React', 'Tailwind CSS'],
    year: 2026,
    status: 'wip',
    repo: 'https://github.com/Rohit-48/Cyberpunk-Components-Library',
  },
  {
    title: 'T-Browsee',
    tagline: 'A command-line searching tool.',
    description: 'A command-line searching tool built with Rust, Actix-web and Tokio.',
    highlights: ['Async Rust with Tokio', 'CLI built on Clap'],
    stack: ['Rust', 'Clap', 'Tokio', 'Actix-web'],
    year: 2026,
    status: 'wip',
    repo: 'https://github.com/Rohit-48/T-Browsee',
  },
  {
    title: 'DevHub',
    tagline: 'A terminal workspace manager with a keyboard-driven dashboard.',
    description:
      'A terminal-based workspace manager that scans your project root, tracks git state, scores project health, and gives you a keyboard-driven dashboard for active work.',
    highlights: ['Scans a project root and tracks git state', 'Project health scoring', 'Keyboard-driven TUI dashboard'],
    stack: ['Rust', 'Ratatui', 'Crossterm'],
    year: 2026,
    status: 'live',
    repo: 'https://github.com/Rohit-48/HUBEEE',
  },
  {
    title: 'My-Crate',
    tagline: 'Self-hosted publishing for Obsidian notes.',
    description:
      'A lightweight, self-hosted publishing system built for Obsidian users who want full control over their knowledge. It turns markdown notes into a fast, customisable, developer-friendly website, without subscription lock-in.',
    highlights: ['Markdown notes to a fast static site', 'Self-hosted, no subscription lock-in', 'Rust tooling with an Astro front end'],
    stack: ['Rust', 'Cargo', 'Astro'],
    year: 2026,
    status: 'live',
    repo: 'https://github.com/Rohit-48/My-Crate',
  },
  {
    title: 'NeuroLink',
    tagline: 'Peer-to-peer file sharing on your local network.',
    description:
      'NeuroLink Monorepo v2.0: peer-to-peer file sharing across devices on the same local network, with dual runtime support: Express (Node.js) and Rust (Axum).',
    highlights: ['LAN peer-to-peer transfers', 'Two interchangeable back ends: Express and Axum'],
    stack: ['Rust', 'Axum', 'Express', 'Node.js'],
    year: 2026,
    status: 'live',
    repo: 'https://github.com/Rohit-48/Neurolink',
  },
  {
    title: 'Cyberdeck',
    tagline: 'Cyberpunk-styled project and task management.',
    description: 'A project and task management web app inspired by the Cyberpunk aesthetic.',
    highlights: ['Projects and tasks in one board', 'Cyberpunk UI'],
    stack: ['Next.js', 'TypeScript', 'Tailwind CSS'],
    year: 2025,
    status: 'live',
    live: 'https://cyberchoom.netlify.app/',
    repo: 'https://github.com/Rohit-48/CYBERDECK',
  },
  {
    title: 'Task.rs',
    tagline: 'A blazingly fast task manager.',
    description: 'A blazingly fast task manager built with a Rust back end and a React front end.',
    highlights: ['Actix-web API', 'React front end'],
    stack: ['Rust', 'Actix-web', 'React'],
    year: 2025,
    status: 'live',
    repo: 'https://github.com/Rohit-48/Task-M',
  },
  {
    title: 'Yappington',
    tagline: 'The ultimate yap-log template for techies.',
    description: 'The ultimate yap log template for techies. Minimalist and monochrome.',
    highlights: ['MDX posts', 'Minimal monochrome design'],
    stack: ['Next.js', 'TypeScript', 'MDX'],
    year: 2025,
    status: 'live',
    repo: 'https://github.com/Rohit-48/Yappington',
  },
  {
    title: 'Yapitte',
    tagline: 'A social media platform.',
    description: 'A social media platform built with Django and Python.',
    highlights: ['Django back end with SQL storage'],
    stack: ['Django', 'Python', 'SQL'],
    year: 2025,
    status: 'live',
    repo: 'https://github.com/Rohit-48/Django-Project',
  },
  {
    title: 'Retro Desk',
    tagline: 'This site: a Blender-baked 3D desk with a working computer inside.',
    description:
      'A night-time retro gaming desk modelled and light-baked in Blender with Python, rendered with React Three Fiber. The CRT boots PIP OS: a desktop with this browser, a notepad and a chiptune music player.',
    highlights: [
      'Scripted Blender scene, Cycles bake, Draco-compressed glTF',
      'DOM desktop laid exactly over the projected CRT glass',
      'Original chiptunes synthesised live with WebAudio',
    ],
    stack: ['Blender', 'Python', 'Three.js', 'React Three Fiber', 'TypeScript'],
    year: 2026,
    status: 'live',
  },
]

export type BlogPost = { date: string; title: string; summary: string; tags: string[]; url: string }

export const BLOG: BlogPost[] = [
  {
    date: '01 May 2026',
    title: "My Neovim Config: I'm slowly becoming vim guy.",
    summary: 'A practical tour of my NvChad-based Neovim setup for LSP, formatting, debugging, navigation, and daily terminal-first development.',
    tags: ['Neovim', 'NvChad', 'LSP', 'Developer Tools'],
    url: 'https://rohitvince.in/blogs/nvim-stuff',
  },
  {
    date: '30 Jan 2026',
    title: 'Cloudflare Tunnel (cloudflared): Expose Local Services Without Port Forwarding',
    summary: 'A quick mental model for how Cloudflare Tunnel works and why it’s safer than port forwarding.',
    tags: ['Cloudflare', 'Tunnel', 'Self-hosting', 'Networking', 'NixOS'],
    url: 'https://rohitvince.in/blogs/cloudflared-tunnel',
  },
  {
    date: '08 Dec 2025',
    title: 'NixOS: A Purely Functional Linux Distribution',
    summary: 'In meme lang: the ultimate boss of the distro fight.',
    tags: ['Nix', 'NixOS', 'Distro', 'Linux'],
    url: 'https://rohitvince.in/blogs/nixos-distro',
  },
]

/** Social / elsewhere links (label, what it's for, url). */
export const LINKS: { label: string; note: string; url: string }[] = [
  { label: 'GitHub', note: 'Open source', url: 'https://github.com/Rohit-48' },
  { label: 'Codeberg', note: 'Slowly migrating here', url: 'https://codeberg.org/giyucode' },
  { label: 'X', note: 'Short thoughts', url: 'https://x.com/rohitcpp' },
  { label: 'LinkedIn', note: 'Career', url: 'https://linkedin.com/in/rohit48' },
  { label: 'Discord', note: 'Chat', url: 'https://discord.com/users/rohitvince0' },
  { label: 'Notes', note: 'Innerverse', url: 'https://notes.rohitxyz.me/' },
  { label: 'Coffee', note: 'Support', url: 'https://buymeacoffee.com/rohit77' },
  { label: 'Pinterest', note: 'Inspiration', url: 'https://pin.it/6H1ZDBaie' },
  { label: 'LeetCode', note: 'Self-aware', url: 'https://leetcode.com/u/rohit-48/' },
  { label: 'Kaggle', note: 'Self-enlightenment', url: 'https://www.kaggle.com/rohitmandavkar48' },
  { label: 'GitLab', note: 'Open source', url: 'https://gitlab.com/giyucode' },
  { label: 'Behance', note: 'Design', url: 'https://www.behance.net/rohitmandavkar' },
  { label: 'Defcon.social', note: 'Fediverse', url: 'https://defcon.social/@rohitzeeenx' },
]

/** Sites that refuse to be shown inside the Pip Browser; links to them open a real tab. */
export const NO_FRAME = /(^https:\/\/(www\.)?(github\.com|x\.com|linkedin\.com|discord\.com|codeberg\.org|gitlab\.com|behance\.net|pin\.it|leetcode\.com|kaggle\.com|buymeacoffee\.com|defcon\.social))/
