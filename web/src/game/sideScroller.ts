// Attract-mode side-scroller drawn into the CRT canvas (256x224).
// An AI-driven Pip auto-runs, hops onto platforms, grabs gems and stomps slimes.
import { drawText, textWidth } from './pixelFont'
import {
  BOLT, GEM, GEM_PAL, PIP_JUMP, PIP_PALETTE, PIP_RUN_A, PIP_RUN_B, SLIME_A, SLIME_B, SLIME_PAL, bake,
} from './sprites'

export const SCREEN_W = 256
export const SCREEN_H = 224
const GROUND = 192
const PLAT_Y = 144
const SPEED = 48
const GRAVITY = 620
const JUMP_V = -265
const PIP_X = 56

type Platform = { x: number; len: number; bolt: number }
type Gem = { x: number; y: number; taken: boolean }
type Slime = { x: number; dead: number }
type Popup = { x: number; y: number; t: number; text: string }

function blockCanvas(kind: 'stone' | 'bolt') {
  const c = document.createElement('canvas')
  c.width = c.height = 16
  const g = c.getContext('2d')!
  const r = (x: number, y: number, w: number, h: number, col: string) => {
    g.fillStyle = col
    g.fillRect(x, y, w, h)
  }
  if (kind === 'stone') {
    r(0, 0, 16, 16, '#7a5aa0'); r(0, 0, 16, 2, '#a08ac8'); r(0, 14, 16, 2, '#4a3470'); r(14, 0, 2, 16, '#4a3470')
    r(0, 7, 16, 1, '#4a3470'); r(7, 0, 1, 7, '#4a3470'); r(3, 8, 1, 6, '#4a3470')
  } else {
    r(0, 0, 16, 16, '#a06010'); r(1, 1, 14, 14, '#f0b030'); r(1, 1, 14, 1, '#ffe080')
    g.drawImage(bake(BOLT, { '#': '#5a2a0a' }), 4, 4)
  }
  return c
}

function skyCanvas() {
  const c = document.createElement('canvas')
  c.width = SCREEN_W
  c.height = GROUND
  const g = c.getContext('2d')!
  const grad = g.createLinearGradient(0, 0, 0, GROUND)
  grad.addColorStop(0, '#5aa8ff')
  grad.addColorStop(1, '#b0dcff')
  g.fillStyle = grad
  g.fillRect(0, 0, SCREEN_W, GROUND)
  return c
}

function groundCanvas() {
  const c = document.createElement('canvas')
  c.width = SCREEN_W + 16
  c.height = SCREEN_H - GROUND
  const g = c.getContext('2d')!
  g.fillStyle = '#9a5a30'; g.fillRect(0, 0, c.width, c.height)
  g.fillStyle = '#6a3a1a'
  for (let ty = 4; ty < c.height; ty += 8) {
    g.fillRect(0, ty, c.width, 1)
    for (let tx = 0; tx < c.width; tx += 16) g.fillRect(tx + ((ty / 8) % 2 ? 8 : 0), ty, 1, 8)
  }
  g.fillStyle = '#4ac04a'; g.fillRect(0, 0, c.width, 4)
  g.fillStyle = '#2e8a2e'; g.fillRect(0, 4, c.width, 1)
  return c
}

function cloud(g: CanvasRenderingContext2D, cx: number, cy: number) {
  g.fillStyle = '#ffffff'
  for (const [dx, dy, r] of [[-11, 0, 8], [0, -5, 11], [12, 0, 8]]) {
    g.beginPath(); g.arc(cx + dx, cy + dy, r, 0, Math.PI * 2); g.fill()
  }
  g.fillRect(cx - 18, cy, 38, 8)
  g.fillStyle = '#c8e4ff'; g.fillRect(cx - 18, cy + 7, 38, 1)
}

export function createSideScroller() {
  const spr = {
    runA: bake(PIP_RUN_A, PIP_PALETTE), runB: bake(PIP_RUN_B, PIP_PALETTE), jump: bake(PIP_JUMP, PIP_PALETTE),
    slimeA: bake(SLIME_A, SLIME_PAL), slimeB: bake(SLIME_B, SLIME_PAL), gem: bake(GEM, GEM_PAL),
    stone: blockCanvas('stone'), bolt: blockCanvas('bolt'), sky: skyCanvas(), ground: groundCanvas(),
  }
  let t = 0, camX = 0, score = 0, gems = 0, genX = 140
  const pip = { y: GROUND - 16, vy: 0, grounded: true, hurt: 0 }
  let platforms: Platform[] = []
  let gemList: Gem[] = []
  let slimes: Slime[] = []
  let popups: Popup[] = []
  let seed = 7
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)

  function generate() {
    while (genX < camX + SCREEN_W + 80) {
      const k = rnd()
      if (k < 0.45) {
        const len = 3 + Math.floor(rnd() * 4)
        const p: Platform = { x: genX + 30, len, bolt: Math.floor(rnd() * len) }
        platforms.push(p)
        for (let i = 0; i < len; i++) if (i !== p.bolt) gemList.push({ x: p.x + i * 16 + 4, y: PLAT_Y - 18, taken: false })
        genX = p.x + len * 16 + 40
      } else if (k < 0.75) {
        slimes.push({ x: genX + 50, dead: 0 })
        genX += 120
      } else {
        for (let i = 0; i < 3; i++) gemList.push({ x: genX + 30 + i * 14, y: [168, 156, 168][i], taken: false })
        genX += 110
      }
    }
    const minX = camX - 60
    platforms = platforms.filter((p) => p.x + p.len * 16 > minX)
    gemList = gemList.filter((g) => g.x > minX && !(g.taken && g.x < camX))
    slimes = slimes.filter((s) => s.x > minX)
  }

  function update(dt: number) {
    t += dt
    camX += SPEED * dt
    const px = camX + PIP_X + 6 // pip feet centre (world)
    generate()

    // --- AI: decide to jump
    if (pip.grounded) {
      const onPlatform = pip.y + 16 <= PLAT_Y + 0.5
      const slimeAhead = slimes.some((s) => !s.dead && s.x - px > 4 && s.x - px < 26)
      const platAhead = !onPlatform && platforms.some((p) => p.x - px > 14 && p.x - px < 30)
      const gemArc = !onPlatform && gemList.some((g) => !g.taken && g.y < 170 && g.x - px > 10 && g.x - px < 24)
      if (slimeAhead || platAhead || gemArc) {
        pip.vy = JUMP_V
        pip.grounded = false
      }
    }

    // --- physics
    const prevFeet = pip.y + 16
    pip.vy += GRAVITY * dt
    pip.y += pip.vy * dt
    const feet = pip.y + 16
    pip.grounded = false
    if (pip.vy >= 0) {
      for (const p of platforms) {
        if (px >= p.x - 2 && px <= p.x + p.len * 16 + 2 && prevFeet <= PLAT_Y + 1 && feet >= PLAT_Y) {
          pip.y = PLAT_Y - 16; pip.vy = 0; pip.grounded = true
        }
      }
      if (feet >= GROUND) {
        pip.y = GROUND - 16; pip.vy = 0; pip.grounded = true
      }
    }

    // --- gems
    for (const g of gemList) {
      if (!g.taken && Math.abs(g.x + 3 - px) < 8 && g.y + 7 > pip.y && g.y < pip.y + 16) {
        g.taken = true; gems++; score += 100
        popups.push({ x: g.x - camX, y: g.y, t: 0, text: '+100' })
      }
    }
    // --- slimes
    for (const s of slimes) {
      if (s.dead) { s.dead += dt; continue }
      s.x -= 10 * dt
      if (Math.abs(s.x + 5 - px) < 9 && pip.y + 16 > GROUND - 8) {
        if (pip.vy > 0 && prevFeet <= GROUND - 6) {
          s.dead = 0.001; pip.vy = -190; score += 200
          popups.push({ x: s.x - camX, y: GROUND - 18, t: 0, text: '+200' })
        } else if (pip.hurt <= 0) pip.hurt = 0.8
      }
    }
    pip.hurt -= dt
    popups.forEach((p) => (p.t += dt))
    popups = popups.filter((p) => p.t < 0.8)
  }

  function draw(g: CanvasRenderingContext2D) {
    g.imageSmoothingEnabled = false
    g.drawImage(spr.sky, 0, 0)
    // clouds (parallax 0.25)
    for (const [cx, cy] of [[44, 54], [150, 40], [222, 74], [330, 50], [430, 64]]) {
      const x = ((((cx - camX * 0.25) % 512) + 512) % 512) - 40
      cloud(g, Math.floor(x), cy)
    }
    // hills (parallax 0.5)
    for (const [hx, r, col] of [[60, 42, '#3aa070'], [196, 32, '#2e8a60'], [300, 48, '#3aa070']] as const) {
      const x = ((((hx - camX * 0.5) % 384) + 384) % 384) - 50
      g.fillStyle = col
      g.beginPath(); g.arc(Math.floor(x), GROUND + 12, r, Math.PI, 0); g.fill()
    }
    // ground
    g.drawImage(spr.ground, -Math.floor(camX % 16), GROUND)
    const cx = Math.floor(camX)
    for (const p of platforms)
      for (let i = 0; i < p.len; i++) g.drawImage(i === p.bolt ? spr.bolt : spr.stone, p.x + i * 16 - cx, PLAT_Y)
    for (const gm of gemList)
      if (!gm.taken) g.drawImage(spr.gem, Math.floor(gm.x - cx), Math.floor(gm.y + Math.sin(t * 4 + gm.x) * 1.5))
    for (const s of slimes) {
      if (s.dead > 0.35) continue
      const img = s.dead ? spr.slimeB : Math.floor(t * 3 + s.x) % 2 ? spr.slimeA : spr.slimeB
      g.drawImage(img, Math.floor(s.x - cx), GROUND - 7)
    }
    // pip
    const blink = pip.hurt > 0 && Math.floor(t * 20) % 2 === 0
    if (!blink) {
      const img = !pip.grounded ? spr.jump : Math.floor(t * 8) % 2 ? spr.runA : spr.runB
      g.drawImage(img, PIP_X, Math.floor(pip.y))
    }
    for (const p of popups) drawText(g, p.x, p.y - p.t * 24, p.text, '#ffffff', 1, '#203060')
    // HUD
    const zone = 1 + Math.floor(camX / 2400)
    drawText(g, 8, 8, `SCORE ${String(score).padStart(6, '0')}`, '#ffffff', 1, '#203060')
    drawText(g, 108, 8, `GEMS x${String(gems).padStart(2, '0')}`, '#ffffff', 1, '#203060')
    const z = `ZONE ${zone}`
    drawText(g, SCREEN_W - 8 - textWidth(z), 8, z, '#ffffff', 1, '#203060')
    if (Math.floor(t * 1.5) % 2 === 0)
      drawText(g, (SCREEN_W - textWidth('PRESS START')) >> 1, 30, 'PRESS START', '#ffe080', 1, '#203060')
  }

  /** manual jump (desk controllers); double-jump allowed once in the air for fun */
  let airJumps = 0
  function jump() {
    if (pip.grounded) airJumps = 0
    else if (airJumps++ > 0) return
    pip.vy = JUMP_V
    pip.grounded = false
  }

  return { update, draw, jump }
}
