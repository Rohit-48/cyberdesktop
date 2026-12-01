// Original pixel sprites. "Pip" matches the voxel mascot modelled in Blender.

export const PIP_PALETTE: Record<string, string> = {
  O: '#ff8a3a', D: '#c45a1a', C: '#ffe0b0', K: '#1a1020',
  T: '#2ec4b6', t: '#1a8a80', B: '#5a3020',
}

const PIP_TOP = [
  '..O......O..',
  '.OD......DO.',
  '.OOOOOOOOOO.',
  'OOOOOOOOOOOO',
  'OOCCCCCCCCOO',
  'OCCKCCCCKCCO',
  'OCCKCCCCKCCO',
  'OCCCCCCCCCCO',
  '.OCCCKKCCCO.',
  '..DOOOOOOD..',
  '..TTTTTTTT..',
  '.CTTTTTTTTC.',
  '..TTtTTtTT..',
]
export const PIP_STAND = [...PIP_TOP, '..TTT..TTT..', '..BB....BB..', '.BBB....BBB.']
export const PIP_RUN_A = [...PIP_TOP, '.TTT....TTT.', '.BB......BB.', 'BBB.......BB']
export const PIP_RUN_B = [...PIP_TOP, '...TTTTTT...', '...BB.BB....', '..BBB.BBB...']
export const PIP_JUMP = [
  ...PIP_TOP.slice(0, 10),
  'C.TTTTTTTT.C',
  '..TTTTTTTT..',
  '..TTtTTtTT..',
  '.TTT....TTT.',
  '.BB......BB.',
  '.B........B.',
]

export const BOLT = ['....##..', '...##...', '..##....', '.######.', '....##..', '...##...', '..##....', '.##.....']

export const SLIME_A = ['...GGGG...', '.GGGGGGGG.', 'GGGKGGKGGG', 'GGGKGGKGGG', 'GGGGGGGGGG', 'GgGGGGGGgG', '.gggggggg.']
export const SLIME_B = ['..........', '..GGGGGG..', '.GGGGGGGG.', 'GGGKGGKGGG', 'GGGKGGKGGG', 'GgGGGGGGgG', 'gggggggggg']
export const SLIME_PAL = { G: '#60d060', g: '#38a038', K: '#1a1020' }

export const GEM = ['...#...', '..#W#..', '.#WW##.', '#######', '.#####.', '..###..', '...#...']
export const GEM_PAL = { '#': '#30c8f0', W: '#d8f8ff' }

/** Pre-render a sprite into its own canvas so drawing is a single drawImage. */
export function bake(rows: string[], pal: Record<string, string>, scale = 1): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = rows[0].length * scale
  c.height = rows.length * scale
  const ctx = c.getContext('2d')!
  rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      const col = pal[ch]
      if (col) {
        ctx.fillStyle = col
        ctx.fillRect(x * scale, y * scale, scale, scale)
      }
    }),
  )
  return c
}
