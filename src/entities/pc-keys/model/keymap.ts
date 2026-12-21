import { type Chord, chordType, FIRST_MIDI } from '@/shared/lib/music';

/**
 * Мелодия: один верхний ряд. Буквы Q W E R T Y U I O P [ ] \ — белые клавиши начиная с «до»,
 * цифры над ними — чёрные. Смещение — в полутонах от «до» выбранной октавы.
 */
export const MELODY_CODES: readonly (readonly [code: string, offset: number])[] = [
  ['KeyQ', 0],
  ['Digit2', 1],
  ['KeyW', 2],
  ['Digit3', 3],
  ['KeyE', 4],
  ['KeyR', 5],
  ['Digit5', 6],
  ['KeyT', 7],
  ['Digit6', 8],
  ['KeyY', 9],
  ['Digit7', 10],
  ['KeyU', 11],
  ['KeyI', 12],
  ['Digit9', 13],
  ['KeyO', 14],
  ['Digit0', 15],
  ['KeyP', 16],
  ['BracketLeft', 17],
  ['Equal', 18],
  ['BracketRight', 19],
  ['Backspace', 20],
  ['Backslash', 21],
];
export const MELODY_OFFSET = new Map(MELODY_CODES);
/** Сколько полутонов занимает зона мелодии (от Q до \). */
export const MELODY_SPAN = 21;

/** Между ми–фа и си–до чёрной клавиши нет, поэтому эти клавиши молчат. */
export const SILENT_CODES: readonly string[] = ['Digit4', 'Digit8', 'Minus'];

/** Ряды клавиатуры для схемы в справке. */
export const DIGIT_ROW: readonly string[] = [
  'Digit1',
  'Digit2',
  'Digit3',
  'Digit4',
  'Digit5',
  'Digit6',
  'Digit7',
  'Digit8',
  'Digit9',
  'Digit0',
  'Minus',
  'Equal',
  'Backspace',
];
export const LETTER_ROW: readonly string[] = [
  'KeyQ',
  'KeyW',
  'KeyE',
  'KeyR',
  'KeyT',
  'KeyY',
  'KeyU',
  'KeyI',
  'KeyO',
  'KeyP',
  'BracketLeft',
  'BracketRight',
  'Backslash',
];

export type KeyLabelStyle = 'latin' | 'cyr';

const SYMBOLS: Record<string, string> = { BracketLeft: '[', BracketRight: ']', Equal: '=', Minus: '−', Backspace: '⌫', Backslash: '\\' };
const CYRILLIC: Record<string, string> = {
  KeyQ: 'Й',
  KeyW: 'Ц',
  KeyE: 'У',
  KeyR: 'К',
  KeyT: 'Е',
  KeyY: 'Н',
  KeyU: 'Г',
  KeyI: 'Ш',
  KeyO: 'Щ',
  KeyP: 'З',
  BracketLeft: 'Х',
  BracketRight: 'Ъ',
  KeyZ: 'Я',
  KeyX: 'Ч',
  KeyC: 'С',
  KeyV: 'М',
  KeyB: 'И',
  KeyN: 'Т',
  KeyM: 'Ь',
};

/** Что написано на клавише компьютера. */
export function keyLabel(code: string, style: KeyLabelStyle): string {
  if (style === 'cyr' && CYRILLIC[code]) return CYRILLIC[code];
  return SYMBOLS[code] ?? code.replace('Key', '').replace('Digit', '');
}

/** Подпись клавиши компьютера для ноты со смещением offset от начала зоны мелодии. */
export function labelForOffset(offset: number, style: KeyLabelStyle): string | undefined {
  const entry = MELODY_CODES.find(([, o]) => o === offset);
  return entry ? keyLabel(entry[0], style) : undefined;
}

// ---------- Аккомпанемент: нижний ряд Z X C V B N M — аккорды тональности ----------

export const ACCOMP_CODES: readonly string[] = ['KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM'];

export interface AccompKey {
  id: string;
  title: string;
  tonic: number;
  minor: boolean;
  flats: boolean;
}

export const ACCOMP_KEYS: readonly AccompKey[] = [
  { id: 'C', title: 'До мажор', tonic: 0, minor: false, flats: false },
  { id: 'G', title: 'Соль мажор', tonic: 7, minor: false, flats: false },
  { id: 'D', title: 'Ре мажор', tonic: 2, minor: false, flats: false },
  { id: 'A', title: 'Ля мажор', tonic: 9, minor: false, flats: false },
  { id: 'E', title: 'Ми мажор', tonic: 4, minor: false, flats: false },
  { id: 'F', title: 'Фа мажор', tonic: 5, minor: false, flats: true },
  { id: 'Bb', title: 'Си-бемоль мажор', tonic: 10, minor: false, flats: true },
  { id: 'Am', title: 'Ля минор', tonic: 9, minor: true, flats: false },
  { id: 'Em', title: 'Ми минор', tonic: 4, minor: true, flats: false },
  { id: 'Dm', title: 'Ре минор', tonic: 2, minor: true, flats: true },
];

type Degree = readonly [roman: string, semitones: number, type: Chord['type']];
/** Ступени мажора: I ii iii IV V vi и доминантсептаккорд. */
const MAJOR_DEGREES: readonly Degree[] = [
  ['I', 0, 'maj'],
  ['ii', 2, 'min'],
  ['iii', 4, 'min'],
  ['IV', 5, 'maj'],
  ['V', 7, 'maj'],
  ['vi', 9, 'min'],
  ['V7', 7, '7'],
];
/** Ступени минора: натуральный минор, но пятая ступень мажорная (как в гармоническом). */
const MINOR_DEGREES: readonly Degree[] = [
  ['i', 0, 'min'],
  ['III', 3, 'maj'],
  ['iv', 5, 'min'],
  ['V', 7, 'maj'],
  ['VI', 8, 'maj'],
  ['VII', 10, 'maj'],
  ['V7', 7, '7'],
];

const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

export interface AccompChord {
  code: string;
  roman: string;
  /** «C», «Dm», «G7» */
  name: string;
  chord: Chord;
}

export const accompKey = (id: string): AccompKey => ACCOMP_KEYS.find((k) => k.id === id) ?? (ACCOMP_KEYS[0] as AccompKey);

/** Семь аккордов тональности — по одному на клавиши Z X C V B N M. */
export function accompChords(keyId: string): AccompChord[] {
  const key = accompKey(keyId);
  return (key.minor ? MINOR_DEGREES : MAJOR_DEGREES).map(([roman, semitones, type], index) => {
    const root = (key.tonic + semitones) % 12;
    const names = key.flats ? FLAT_NAMES : SHARP_NAMES;
    return { code: ACCOMP_CODES[index] as string, roman, name: `${names[root]}${chordType(type).suffix}`, chord: { root, type } };
  });
}

/** Ноты аккорда аккомпанемента: тесное расположение, целиком на октаву ниже зоны мелодии. */
export function accompNotes(chord: Chord, base: number): number[] {
  let notes = chordType(chord.type).intervals.map((i) => base - 12 + chord.root + i);
  while (Math.max(...notes) >= base) notes = notes.map((n) => n - 12);
  while (Math.min(...notes) < FIRST_MIDI) notes = notes.map((n) => n + 12);
  return notes;
}
