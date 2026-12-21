import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { readLegacyState, type Size, STORAGE_PREFIX } from '@/shared/lib';
import { computeKeyboardView, DEFAULT_LAYOUTS, type KeyboardView, type Layout, type Orientation, orientationOf } from '../lib/geometry';

/** Чем занят учитель: играет, расставляет подсказки, показывает аккорды или разучивает мелодию. */
export type Mode = 'play' | 'hints' | 'chords' | 'songs';
export type FrontPanel = 'kb' | 'board';

interface WorkspaceState {
  // сохраняется
  mode: Mode;
  front: FrontPanel;
  layouts: Record<Orientation, Layout>;
  /** замок: клавиатуру нельзя сдвинуть или изменить */
  locked: boolean;
  // не сохраняется: размеры экрана
  area: Size;
  rem: number;
  /** высота панели режима (подсказки / аккорды / мелодии) — она лежит поверх рабочей области */
  barH: number;
  setMode: (mode: Mode) => void;
  setFront: (front: FrontPanel) => void;
  setLocked: (locked: boolean) => void;
  setLayout: (orientation: Orientation, patch: Partial<Layout>) => void;
  resetLayout: (orientation: Orientation) => void;
  setMetrics: (patch: Partial<Pick<WorkspaceState, 'area' | 'rem' | 'barH'>>) => void;
}

const legacyApp = readLegacyState<{ layouts: Record<Orientation, Partial<Layout>>; locked: boolean }>('app');
const legacyUi = readLegacyState<{ mode: 'play' | 'hints' | 'learn' }>('ui');
const legacyLesson = readLegacyState<{ tab: 'chord' | 'lessons' }>('lesson');

const legacyMode = (): Mode => {
  if (legacyUi.mode === 'learn') return legacyLesson.tab === 'lessons' ? 'songs' : 'chords';
  return legacyUi.mode ?? 'play';
};

const withDefaults = (saved: Partial<Record<Orientation, Partial<Layout>>> | undefined): Record<Orientation, Layout> => ({
  landscape: { ...structuredClone(DEFAULT_LAYOUTS.landscape), ...saved?.landscape },
  portrait: { ...structuredClone(DEFAULT_LAYOUTS.portrait), ...saved?.portrait },
});

export const useWorkspace = create<WorkspaceState>()(
  persist(
    (set) => ({
      mode: legacyMode(),
      front: 'kb',
      layouts: withDefaults(legacyApp.layouts),
      locked: legacyApp.locked ?? true,
      area: { w: 0, h: 0 },
      rem: 16,
      barH: 0,
      setMode: (mode) => set({ mode }),
      setFront: (front) => set({ front }),
      setLocked: (locked) => set({ locked }),
      setLayout: (orientation, patch) =>
        set((s) => ({ layouts: { ...s.layouts, [orientation]: { ...s.layouts[orientation], ...patch } } })),
      resetLayout: (orientation) =>
        set((s) => ({ layouts: { ...s.layouts, [orientation]: structuredClone(DEFAULT_LAYOUTS[orientation]) } })),
      setMetrics: (patch) => set(patch),
    }),
    {
      name: `${STORAGE_PREFIX}workspace`,
      version: 1,
      partialize: (s) => ({ mode: s.mode, front: s.front, layouts: s.layouts, locked: s.locked }),
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<WorkspaceState>;
        return { ...current, ...saved, layouts: saved.layouts ? withDefaults(saved.layouts) : current.layouts };
      },
    },
  ),
);

/** Текущая ориентация, расположение и клавиатура в пикселях — по состоянию на момент вызова. */
export function currentKeyboard(): { orientation: Orientation; layout: Layout; view: KeyboardView; area: Size } {
  const s = useWorkspace.getState();
  const orientation = orientationOf(s.area);
  const layout = s.layouts[orientation];
  return { orientation, layout, view: computeKeyboardView(layout, s.area, s.rem), area: s.area };
}

/** Изменить расположение для текущей ориентации экрана. */
export function patchLayout(patch: Partial<Layout>): void {
  const s = useWorkspace.getState();
  s.setLayout(orientationOf(s.area), patch);
}
