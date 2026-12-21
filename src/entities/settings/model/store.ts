import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { HallSize } from '@/shared/audio';
import { readLegacyState, STORAGE_PREFIX } from '@/shared/lib';
import type { NoteNameStyle } from '@/shared/lib/music';

/** Оформление: тёмная «студия» или светлая тема. */
export type Theme = 'dark' | 'light';

export interface Settings {
  /** подписи нот на клавишах */
  names: NoteNameStyle;
  showOctave: boolean;
  volume: number;
  /** громкость нажатия, 0.2…1 */
  velocity: number;
  /** брать силу нажатия от экрана, если он её передаёт */
  pressureAuto: boolean;
  /** диагональ экрана в дюймах — чтобы считать размер клавиш в миллиметрах */
  screenDiag: number;
  /** комфортный охват ладони, см */
  handCm: number;
  /** подключать MIDI-клавиатуру */
  midi: boolean;
  theme: Theme;
  /** зал: эхо вокруг рояля */
  hall: HallSize;
}

export const DEFAULT_SETTINGS: Settings = {
  names: 'ru',
  showOctave: false,
  volume: 0.8,
  velocity: 0.7,
  pressureAuto: false,
  screenDiag: 65,
  handCm: 18,
  midi: true,
  theme: 'dark',
  hall: 'small',
};

const legacy = readLegacyState<{ settings: Partial<Settings> }>('app');

export const useSettings = create<Settings & { setSettings: (patch: Partial<Settings>) => void }>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      ...legacy.settings,
      setSettings: (patch) => set(patch),
    }),
    { name: `${STORAGE_PREFIX}settings`, version: 1 },
  ),
);

/** Сколько пикселей экрана в одном миллиметре (по диагонали из настроек). */
export const pxPerMm = (screenDiag: number): number => Math.hypot(window.screen.width, window.screen.height) / (screenDiag * 25.4);
