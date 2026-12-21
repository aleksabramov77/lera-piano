/** Раскладка 88 клавиш: координаты в ширинах белой клавиши (0…52). */
export interface KeyGeometry {
  midi: number;
  black: boolean;
  /** левый край, в белых клавишах */
  x: number;
  /** ширина, в белых клавишах */
  w: number;
}

export const FIRST_MIDI = 21;
export const LAST_MIDI = 108;
export const WHITE_COUNT = 52;
export const BLACK_WIDTH = 0.6;

const BLACK_PITCH_CLASSES = new Set([1, 3, 6, 8, 10]);
/** Сдвиг чёрной клавиши от границы белых, как на настоящем рояле. */
const BLACK_SHIFT: Record<number, number> = { 1: -0.09, 3: 0.09, 6: -0.1, 8: 0, 10: 0.1 };

export const pitchClass = (midi: number): number => ((midi % 12) + 12) % 12;
export const isBlackKey = (midi: number): boolean => BLACK_PITCH_CLASSES.has(pitchClass(midi));
export const octaveOf = (midi: number): number => Math.floor(midi / 12) - 1;

export const KEYS: readonly KeyGeometry[] = (() => {
  const keys: KeyGeometry[] = [];
  let white = 0;
  for (let midi = FIRST_MIDI; midi <= LAST_MIDI; midi++) {
    if (isBlackKey(midi)) {
      keys.push({ midi, black: true, x: white - BLACK_WIDTH / 2 + (BLACK_SHIFT[pitchClass(midi)] ?? 0), w: BLACK_WIDTH });
    } else {
      keys.push({ midi, black: false, x: white, w: 1 });
      white++;
    }
  }
  return keys;
})();

export const KEY_BY_MIDI: ReadonlyMap<number, KeyGeometry> = new Map(KEYS.map((k) => [k.midi, k]));
export const WHITE_KEYS: readonly KeyGeometry[] = KEYS.filter((k) => !k.black);
const BLACK_KEYS: readonly KeyGeometry[] = KEYS.filter((k) => k.black);

/** Номер белой клавиши (0…51), на которой или сразу слева от которой стоит нота. */
export function whiteIndex(midi: number): number {
  const key = KEY_BY_MIDI.get(midi);
  if (!key) return 0;
  return key.black ? Math.floor(key.x + BLACK_WIDTH / 2 + 0.2) - 1 : key.x;
}

/** Ширина группы нот в белых клавишах (от левого края самой левой до правого края самой правой). */
export function spanInWhiteKeys(midis: readonly number[]): number {
  if (midis.length === 0) return 0;
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  for (const midi of midis) {
    const key = KEY_BY_MIDI.get(midi);
    if (!key) continue;
    min = Math.min(min, key.x);
    max = Math.max(max, key.x + key.w);
  }
  return max - min;
}

/** Какая клавиша под точкой: x — в белых клавишах от начала клавиатуры, yFrac — доля высоты (0 сверху). */
export function keyAtPoint(x: number, yFrac: number): number | null {
  if (x < 0 || x >= WHITE_COUNT) return null;
  if (yFrac < 0.62) {
    for (const key of BLACK_KEYS) if (x >= key.x && x < key.x + key.w) return key.midi;
  }
  return WHITE_KEYS[Math.floor(x)]?.midi ?? null;
}
