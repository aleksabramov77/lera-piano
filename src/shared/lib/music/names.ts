import { octaveOf, pitchClass } from './keys';

export type NoteNameStyle = 'ru' | 'en' | 'off';

export const NOTE_NAMES_RU = ['До', 'До♯', 'Ре', 'Ре♯', 'Ми', 'Фа', 'Фа♯', 'Соль', 'Соль♯', 'Ля', 'Ля♯', 'Си'] as const;
export const NOTE_NAMES_EN = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'] as const;

export function pitchName(pc: number, style: NoteNameStyle): string {
  if (style === 'off') return '';
  return (style === 'ru' ? NOTE_NAMES_RU : NOTE_NAMES_EN)[pitchClass(pc)] ?? '';
}

export function noteName(midi: number, style: NoteNameStyle, withOctave: boolean): string {
  const name = pitchName(midi, style);
  return name && withOctave ? `${name}${octaveOf(midi)}` : name;
}

const NOTE_RE = /^([A-Ga-g])([#b]?)(-?\d)$/;
const LETTER_PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** «C4», «F#5», «Bb3» → номер MIDI. */
export function parseNoteName(text: string): number {
  const match = NOTE_RE.exec(text);
  if (!match) throw new Error(`Неверная нота: ${text}`);
  const base = LETTER_PC[(match[1] ?? 'C').toUpperCase()] ?? 0;
  const shift = match[2] === '#' ? 1 : match[2] === 'b' ? -1 : 0;
  return (Number(match[3]) + 1) * 12 + base + shift;
}
