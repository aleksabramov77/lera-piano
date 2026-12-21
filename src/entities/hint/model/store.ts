import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { readLegacyState, STORAGE_PREFIX } from '@/shared/lib';

/** Подсказка на клавише: цвет подсветки и/или наклейка. */
export interface Hint {
  color?: string;
  label?: string;
}
export type HintMap = Record<number, Hint>;
export type HintTool = 'highlight' | 'sticker' | 'erase' | 'play';

export const HINT_COLORS = ['#ffd43b', '#ff8787', '#69db7c', '#4dabf7', '#da77f2', '#ffa94d'] as const;
export const DEFAULT_STICKERS = ['1', '2', '3', '4', '5', '★', '♥', '✓', '!', '?'];

interface HintState {
  hints: HintMap;
  stickers: string[];
  savedSets: { name: string; hints: HintMap }[];
  tool: HintTool;
  color: string;
  sticker: string;
  /** тоника для кнопок «гамма мажор / минор» */
  scaleRoot: number;
  set: (patch: Partial<Pick<HintState, 'tool' | 'color' | 'sticker' | 'scaleRoot'>>) => void;
  setHint: (midi: number, hint: Hint | null) => void;
  setHints: (hints: HintMap) => void;
  setStickers: (stickers: string[]) => void;
  saveSet: (name: string) => void;
  deleteSet: (name: string) => void;
}

const legacyApp = readLegacyState<Pick<HintState, 'hints' | 'stickers' | 'savedSets'>>('app');
const legacyUi = readLegacyState<{ hintTool: HintTool; hintColor: string; sticker: string }>('ui');

export const useHints = create<HintState>()(
  persist(
    (set) => ({
      hints: legacyApp.hints ?? {},
      stickers: legacyApp.stickers ?? DEFAULT_STICKERS,
      savedSets: legacyApp.savedSets ?? [],
      tool: legacyUi.hintTool ?? 'highlight',
      color: legacyUi.hintColor ?? HINT_COLORS[0],
      sticker: legacyUi.sticker ?? '1',
      scaleRoot: 0,
      set: (patch) => set(patch),
      setHint: (midi, hint) =>
        set((s) => {
          const hints = { ...s.hints };
          if (hint && (hint.color || hint.label)) hints[midi] = hint;
          else delete hints[midi];
          return { hints };
        }),
      setHints: (hints) => set({ hints }),
      setStickers: (stickers) => set({ stickers }),
      saveSet: (name) => set((s) => ({ savedSets: [...s.savedSets.filter((x) => x.name !== name), { name, hints: s.hints }] })),
      deleteSet: (name) => set((s) => ({ savedSets: s.savedSets.filter((x) => x.name !== name) })),
    }),
    { name: `${STORAGE_PREFIX}hints`, version: 1 },
  ),
);
