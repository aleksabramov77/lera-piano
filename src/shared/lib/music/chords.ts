import { FIRST_MIDI, LAST_MIDI, pitchClass, spanInWhiteKeys } from './keys';
import { NOTE_NAMES_EN, NOTE_NAMES_RU } from './names';

export type ChordTypeId = 'maj' | 'min' | '7' | 'maj7' | 'm7' | 'dim' | 'aug' | 'sus2' | 'sus4';

export interface ChordType {
  id: ChordTypeId;
  label: string;
  ru: string;
  suffix: string;
  intervals: readonly number[];
}

export interface Chord {
  /** тоника, 0 = до … 11 = си */
  root: number;
  type: ChordTypeId;
}

export type Inversion = 'auto' | 0 | 1 | 2;

export const CHORD_TYPES: readonly ChordType[] = [
  { id: 'maj', label: 'мажор', ru: 'мажор', suffix: '', intervals: [0, 4, 7] },
  { id: 'min', label: 'минор', ru: 'минор', suffix: 'm', intervals: [0, 3, 7] },
  { id: '7', label: '7', ru: 'септаккорд (доминантовый)', suffix: '7', intervals: [0, 4, 7, 10] },
  { id: 'maj7', label: 'maj7', ru: 'большой мажорный септаккорд', suffix: 'maj7', intervals: [0, 4, 7, 11] },
  { id: 'm7', label: 'm7', ru: 'минорный септаккорд', suffix: 'm7', intervals: [0, 3, 7, 10] },
  { id: 'dim', label: 'dim', ru: 'уменьшённый', suffix: 'dim', intervals: [0, 3, 6] },
  { id: 'aug', label: 'aug', ru: 'увеличенный', suffix: 'aug', intervals: [0, 4, 8] },
  { id: 'sus2', label: 'sus2', ru: 'sus2', suffix: 'sus2', intervals: [0, 2, 7] },
  { id: 'sus4', label: 'sus4', ru: 'sus4', suffix: 'sus4', intervals: [0, 5, 7] },
];

const MAJOR = CHORD_TYPES[0] as ChordType;
export const chordType = (id: ChordTypeId): ChordType => CHORD_TYPES.find((t) => t.id === id) ?? MAJOR;

/** «Am», «C#maj7» */
export const chordSymbol = (chord: Chord): string =>
  `${(NOTE_NAMES_EN[pitchClass(chord.root)] ?? 'C').replace('♯', '#')}${chordType(chord.type).suffix}`;

/** «Ля минор» */
export const chordTitleRu = (chord: Chord): string => `${NOTE_NAMES_RU[pitchClass(chord.root)] ?? ''} ${chordType(chord.type).ru}`;

const SUFFIX_TO_TYPE: Record<string, ChordTypeId> = {
  '': 'maj',
  maj: 'maj',
  M: 'maj',
  m: 'min',
  min: 'min',
  '-': 'min',
  '7': '7',
  dom7: '7',
  maj7: 'maj7',
  M7: 'maj7',
  '△7': 'maj7',
  m7: 'm7',
  min7: 'm7',
  '-7': 'm7',
  dim: 'dim',
  '°': 'dim',
  aug: 'aug',
  '+': 'aug',
  sus2: 'sus2',
  sus4: 'sus4',
  sus: 'sus4',
};
const LETTER_PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Разбирает запись аккорда латиницей: «Em», «G7», «Bbmaj7». */
export function parseChord(text: string): Chord | null {
  const match = /^\s*([A-Ga-g])([#b♯♭]?)(.*?)\s*$/.exec(text);
  if (!match) return null;
  let root = LETTER_PC[(match[1] ?? '').toUpperCase()];
  if (root === undefined) return null;
  const accidental = match[2];
  if (accidental === '#' || accidental === '♯') root += 1;
  if (accidental === 'b' || accidental === '♭') root -= 1;
  const type = SUFFIX_TO_TYPE[match[3] ?? ''];
  return type ? { root: pitchClass(root), type } : null;
}

/** Ноты аккорда около первой октавы. «auto» выбирает самое компактное обращение. */
export function chordNotes(chord: Chord, inversion: Inversion = 'auto'): number[] {
  const intervals = chordType(chord.type).intervals;
  const base = chord.root <= 6 ? 60 + chord.root : 48 + chord.root;
  const voicing = (inv: number) => {
    const notes = intervals.map((i) => base + i);
    for (let i = 0; i < inv; i++) notes.push((notes.shift() ?? 0) + 12);
    return notes;
  };
  let chosen = 0;
  if (inversion === 'auto') {
    let best = Number.POSITIVE_INFINITY;
    for (let inv = 0; inv < intervals.length; inv++) {
      const span = spanInWhiteKeys(voicing(inv));
      if (span < best - 1e-9) {
        best = span;
        chosen = inv;
      }
    }
  } else chosen = Math.min(inversion, intervals.length - 1);
  return voicing(chosen).filter((m) => m >= FIRST_MIDI && m <= LAST_MIDI);
}

/** Пальцы правой руки для аккорда из n нот. */
export const chordFingers = (count: number): number[] => (count <= 3 ? [1, 3, 5].slice(0, count) : [1, 2, 3, 5].slice(0, count));

/** Узнаёт аккорд по нажатым нотам (три и больше). */
export function detectChord(midis: readonly number[]): Chord | null {
  if (midis.length < 3) return null;
  const sorted = [...midis].sort((a, b) => a - b);
  const classes = new Set(sorted.map(pitchClass));
  const bass = pitchClass(sorted[0] ?? 0);
  const candidates = [bass, ...[...classes].filter((c) => c !== bass)];
  for (const root of candidates) {
    for (const type of CHORD_TYPES) {
      const expected = new Set(type.intervals.map((i) => pitchClass(root + i)));
      if (expected.size === classes.size && [...classes].every((c) => expected.has(c))) return { root, type: type.id };
    }
  }
  return null;
}
