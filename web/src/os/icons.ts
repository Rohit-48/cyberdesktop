// Original 16x16 pixel icons for PIP OS, rendered once to data URLs.
import { bake, PIP_PALETTE, PIP_STAND } from '../game/sprites'

const GLOBE = [
  '.....######.....',
  '...##BBGGBB##...',
  '..#BBGGGGBBBB#..',
  '.#BGGGGGBBBBBB#.',
  '.#BGGGGBBBBGGB#.',
  '#BBBGGGBBBGGGBB#',
  '#BBBBGGBBBGGGBB#',
  '#BBBBBGGBBBGGBB#',
  '#BBBBBGGGBBBBBB#',
  '#BBBBBBGGGBBBBB#',
  '#BBBBBBBGGBBBBB#',
  '.#BBBBBBGBBBGB#.',
  '.#BBBBBBBBBGGB#.',
  '..#BBBBBBBBBB#..',
  '...##BBBBBB##...',
  '.....######.....',
]
const NOTEPAD = [
  '..W.W.W.W.W.W...',
  '.KKKKKKKKKKKKK..',
  '.KYYYYYYYYYYYK..',
  '.KYYYYYYYYYYYK..',
  '.KYLLLLLLLLLYK..',
  '.KYYYYYYYYYYYK..',
  '.KYLLLLLLLLYYK..',
  '.KYYYYYYYYYYYK..',
  '.KYLLLLLLLLLYK..',
  '.KYYYYYYYYYYYK..',
  '.KYLLLLLLYYYYK..',
  '.KYYYYYYYYYYYK..',
  '.KYYYYYYYYYPPK..',
  '.KYYYYYYYYYPK...',
  '.KKKKKKKKKKK....',
  '................',
]
const MUSIC = [
  '................',
  '......KKKKKKKK..',
  '......KMMMMMMK..',
  '......KKKKKKKK..',
  '......K......K..',
  '......K......K..',
  '......K......K..',
  '......K......K..',
  '......K......K..',
  '..KKKKK..KKKKK..',
  '.KMMMMK.KMMMMK..',
  'KMMMMMK.KMMMMK..',
  'KMMMMMK.KMMMMK..',
  '.KMMMK...KMMK...',
  '..KKK.....KK....',
  '................',
]
const PAL = {
  '#': '#1a1030', B: '#3a7ad8', G: '#4ac04a', K: '#1a1020', W: '#9a9aa8', Y: '#fff4c0', L: '#8ab0d8',
  P: '#e0d090', M: '#ff6aa8',
}

const cache = new Map<string, string>()
function url(key: string, rows: string[], pal: Record<string, string>, scale: number) {
  let u = cache.get(key)
  if (!u) {
    u = bake(rows, pal, scale).toDataURL()
    cache.set(key, u)
  }
  return u
}

export const ICONS = {
  browser: () => url('browser', GLOBE, PAL, 2),
  notepad: () => url('notepad', NOTEPAD, PAL, 2),
  music: () => url('music', MUSIC, PAL, 2),
  pip: () => url('pip', PIP_STAND, PIP_PALETTE, 2),
  pipBig: () => url('pipBig', PIP_STAND, PIP_PALETTE, 6),
}
