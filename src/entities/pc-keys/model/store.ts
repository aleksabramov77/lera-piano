import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { pressKey, releaseKey } from '@/shared/audio';
import { clamp, STORAGE_PREFIX } from '@/shared/lib';
import { FIRST_MIDI, LAST_MIDI } from '@/shared/lib/music';
import { accompChords, accompNotes, type KeyLabelStyle, MELODY_SPAN } from './keymap';

interface PcKeysState {
  /** «до», с которого начинается зона мелодии (клавиша Q) */
  base: number;
  /** режим «как ноутбук»: буквы на клавишах пианино */
  show: boolean;
  /** аккомпанемент: нижний ряд Z…M играет аккорды */
  accomp: boolean;
  /** тональность аккомпанемента */
  accompKey: string;
  /** какие буквы писать на клавишах: Q W E или Й Ц У */
  labels: KeyLabelStyle;
  /** транспонирование клавиатуры компьютера, полутоны −6…+6 */
  transpose: number;
  /** аккорд аккомпанемента, который сейчас звучит (не сохраняется) */
  activeChord: string | null;
  set: (patch: Partial<Omit<PcKeysState, 'set'>>) => void;
}

export const MIN_BASE = 24;
export const MAX_BASE = 84;

export const usePcKeys = create<PcKeysState>()(
  persist(
    (set) => ({
      base: 60,
      show: false,
      accomp: false,
      accompKey: 'C',
      labels: 'latin',
      transpose: 0,
      activeChord: null,
      set: (patch) => set(patch),
    }),
    {
      // ключ и поля base/show — те же, что в версиях до 1.7.0
      name: `${STORAGE_PREFIX}pc`,
      version: 1,
      partialize: (s) => ({
        base: s.base,
        show: s.show,
        accomp: s.accomp,
        accompKey: s.accompKey,
        labels: s.labels,
        transpose: s.transpose,
      }),
    },
  ),
);

/** Сдвинуть зону мелодии на октаву. Возвращает новое «до». */
export function shiftPcOctave(direction: 1 | -1): number {
  const s = usePcKeys.getState();
  const base = clamp(s.base + direction * 12, MIN_BASE, MAX_BASE);
  s.set({ base });
  return base;
}

/** Первая и последняя ноты зоны мелодии с учётом транспонирования. */
export function melodyZone(base: number, transpose: number): { from: number; to: number } {
  return { from: clamp(base + transpose, FIRST_MIDI, LAST_MIDI), to: clamp(base + transpose + MELODY_SPAN, FIRST_MIDI, LAST_MIDI) };
}

const sounding = new Map<string, { name: string; notes: number[] }>();
const publishChord = () => {
  const last = [...sounding.values()].pop();
  usePcKeys.setState({ activeChord: last?.name ?? null });
};

/** Нажать аккорд аккомпанемента. source — кто нажал (код клавиши или номер касания). */
export function pressAccompChord(source: string, index: number, velocity: number): void {
  if (sounding.has(source)) return;
  const s = usePcKeys.getState();
  const item = accompChords(s.accompKey)[index];
  if (!item) return;
  const notes = accompNotes(item.chord, s.base)
    .map((n) => n + s.transpose)
    .filter((n) => n >= FIRST_MIDI && n <= LAST_MIDI);
  sounding.set(source, { name: item.name, notes });
  for (const note of notes) pressKey(note, velocity);
  publishChord();
}

export function releaseAccompChord(source: string): void {
  const item = sounding.get(source);
  if (!item) return;
  sounding.delete(source);
  for (const note of item.notes) releaseKey(note);
  publishChord();
}

export function releaseAllAccompChords(): void {
  for (const source of [...sounding.keys()]) releaseAccompChord(source);
}
