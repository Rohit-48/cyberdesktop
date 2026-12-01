// Original chiptune compositions for the PIP OS music player.
// Each step is an 8th note. Tokens: note name (A4, C#5, Bb1), "." rest, "-" hold previous note.
// Drums: k = kick, s = snare, h = hat, . = nothing. Bars are separated by "|" for readability.

export type Track = {
  title: string
  artist: string
  bpm: number
  loops: number
  lead: string[]
  bass: string[]
  drums: string[]
}

const tok = (s: string) => s.replace(/\|/g, ' ').trim().split(/\s+/)
const drum = (s: string) => [...s.replace(/[\s|]/g, '')]

function track(t: {
  title: string; artist: string; bpm: number; loops: number
  sections: { lead: string; bass: string; drums: string }[]
}): Track {
  const lead = t.sections.flatMap((s) => tok(s.lead))
  const bass = t.sections.flatMap((s) => tok(s.bass))
  const drums = t.sections.flatMap((s) => drum(s.drums))
  if (lead.length !== bass.length || lead.length !== drums.length)
    throw new Error(`Track "${t.title}" length mismatch: ${lead.length}/${bass.length}/${drums.length}`)
  return { title: t.title, artist: t.artist, bpm: t.bpm, loops: t.loops, lead, bass, drums }
}

export const TRACKS: Track[] = [
  track({
    title: 'Night Shift', artist: 'PIP OS', bpm: 112, loops: 3,
    sections: [
      {
        lead: 'A4 . C5 E5 D5 . C5 B4 | A4 - - . E4 . A4 B4 | C5 . E5 G5 F5 . E5 D5 | E5 - - - . . . .',
        bass: 'A2 . A2 . A3 . A2 . | F2 . F2 . F3 . F2 . | C3 . C3 . C4 . C3 . | E2 . E2 . E3 . G#2 .',
        drums: 'khshkhsh khshkhsh khshkhsh khskkhss',
      },
      {
        lead: 'E5 . D5 C5 B4 . A4 . | F4 - A4 . C5 . F5 . | G5 . F5 E5 D5 . C5 . | B4 - - - G#4 - - .',
        bass: 'C3 . C3 . C4 . C3 . | F2 . F2 . F3 . F2 . | G2 . G2 . G3 . G2 . | E2 . E2 . E3 . E2 .',
        drums: 'khshkhsh khshkhsh khshkhsh kkskhsss',
      },
    ],
  }),
  track({
    title: 'Pixel Sunrise', artist: 'PIP OS', bpm: 140, loops: 3,
    sections: [
      {
        lead: 'C5 E5 G5 E5 C6 . G5 . | A5 G5 E5 C5 D5 - - . | F5 A5 C6 A5 G5 . E5 . | D5 E5 C5 - - - . .',
        bass: 'C3 . G2 . C3 . G2 . | A2 . E2 . A2 . E2 . | F2 . C3 . F2 . C3 . | G2 . D3 . G2 . B2 .',
        drums: 'khskkhsh khskkhsh khskkhsh khskssss',
      },
      {
        lead: 'E5 . E5 F5 G5 . C5 . | A5 . A5 G5 F5 - E5 . | D5 . D5 E5 F5 . A5 . | G5 - - - G4 A4 B4 .',
        bass: 'A2 . E3 . A2 . E3 . | F2 . C3 . F2 . C3 . | D3 . A2 . D3 . A2 . | G2 . G2 . G2 . G2 .',
        drums: 'khshkhsh khshkhsh khshkhsh kskskkss',
      },
    ],
  }),
  track({
    title: 'Neon Drift', artist: 'PIP OS', bpm: 96, loops: 3,
    sections: [
      {
        lead: 'F4 - Ab4 - C5 - Eb5 - | Db5 - C5 - Ab4 - - - | Bb4 - Db5 - F5 - Eb5 - | C5 - - - - - . .',
        bass: 'F2 . F2 F3 F2 . F2 F3 | Db2 . Db2 Db3 Db2 . Db2 Db3 | Bb1 . Bb1 Bb2 Bb1 . Bb1 Bb2 | C2 . C2 C3 C2 . C2 C3',
        drums: 'khskkhsh khskkhsh khskkhsh khskssss',
      },
      {
        lead: 'Ab4 . C5 . F5 - Eb5 . | Db5 . C5 . Bb4 - Ab4 . | G4 . Bb4 . Eb5 - Db5 . | C5 - - - E4 - G4 -',
        bass: 'F2 . F2 F3 F2 . F2 F3 | Db2 . Db2 Db3 Db2 . Db2 Db3 | Eb2 . Eb2 Eb3 Eb2 . Eb2 Eb3 | C2 . C2 C3 E2 . G2 C3',
        drums: 'khskkhsh khskkhsh khskkhsh kskskkss',
      },
    ],
  }),
]

const SEMI: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }

/** "A4" -> 440 Hz. Returns null for rests/holds. */
export function noteFreq(token: string): number | null {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(token)
  if (!m) return null
  const midi = 12 * (Number(m[3]) + 1) + SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0)
  return 440 * Math.pow(2, (midi - 69) / 12)
}

export const stepSeconds = (t: Track) => 60 / t.bpm / 2
export const trackDuration = (t: Track) => t.lead.length * t.loops * stepSeconds(t)
