// Small canvas textures for the desk clock and the moving city traffic.
import { CanvasTexture, NearestFilter, RepeatWrapping, SRGBColorSpace } from 'three'
import { CHAR_W, drawText } from './pixelFont'
import { bake, PIP_STAND } from './sprites'

function canvasTexture(w: number, h: number) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  const tex = new CanvasTexture(canvas)
  tex.flipY = false
  tex.colorSpace = SRGBColorSpace
  tex.magFilter = NearestFilter
  tex.minFilter = NearestFilter
  tex.generateMipmaps = false
  return { canvas, ctx, tex }
}

/** 64x18 seven-ish segment clock face showing real local time. */
export function createClockTexture() {
  const { ctx, tex } = canvasTexture(64, 18)
  let last = ''
  function update(now = new Date(), h24 = true) {
    const colon = now.getSeconds() % 2 === 0
    const key = `${now.getHours()}:${now.getMinutes()}:${colon}:${h24}`
    if (key === last) return
    last = key
    const h = h24 ? now.getHours() : now.getHours() % 12 || 12
    const hh = String(h).padStart(2, h24 ? '0' : ' ')
    const mm = String(now.getMinutes()).padStart(2, '0')
    ctx.fillStyle = '#04060c'
    ctx.fillRect(0, 0, 64, 18)
    drawText(ctx, 3, 2, '88:88', '#0c2630', 2)
    drawText(ctx, 3, 2, `${hh}${colon ? ':' : ' '}${mm}`, '#40e0ff', 2)
    tex.needsUpdate = true
  }
  update()
  return { tex, update }
}

/** 48x40 handheld LCD: idle Pip, or the playing track with a scrolling title and level bars. */
export function createHandheldTexture() {
  const { ctx, tex } = canvasTexture(48, 40)
  const dark = '#0f380f', mid = '#306230', light = '#8bac0f'
  const pal: Record<string, string> = { O: dark, D: dark, K: dark, T: mid, t: mid, B: mid, C: light }
  const pip = bake(PIP_STAND, pal)
  function draw(playing: boolean, title: string, bars: number[], t: number) {
    ctx.fillStyle = light
    ctx.fillRect(0, 0, 48, 40)
    if (!playing) {
      ctx.drawImage(pip, 18, 6 + (Math.floor(t * 2) % 2))
      drawText(ctx, 3, 26, 'PLAY?', dark)
      ctx.fillStyle = mid
      ctx.fillRect(0, 36, 48, 4)
    } else {
      const label = `${title.toUpperCase()}   `
      const w = label.length * CHAR_W
      const off = Math.floor(t * 18) % w
      drawText(ctx, 2 - off, 2, label + label, dark)
      bars.forEach((v, i) => {
        const h = Math.max(1, Math.round(v * 24))
        ctx.fillStyle = i % 2 ? mid : dark
        ctx.fillRect(3 + i * 7, 36 - h, 5, h)
      })
      ctx.fillStyle = mid
      ctx.fillRect(0, 37, 48, 3)
    }
    tex.needsUpdate = true
  }
  draw(false, '', [], 0)
  return { tex, draw }
}

/** Transparent strip of head/tail lights on the street rows of the city texture; scrolled via UV offset. */
export function createTrafficTexture() {
  const { ctx, tex } = canvasTexture(256, 160)
  tex.wrapS = RepeatWrapping
  let s = 11
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  ctx.clearRect(0, 0, 256, 160)
  for (let x = 0; x < 256; x += 10 + Math.floor(rnd() * 22)) {
    const lane = rnd() < 0.5
    ctx.fillStyle = lane ? '#fff4c0' : '#ff3040'
    const y = lane ? 154 : 157
    ctx.fillRect(x, y, 2, 1)
    ctx.fillRect(x + 4, y, 2, 1)
  }
  tex.needsUpdate = true
  return tex
}
