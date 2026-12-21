import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { type PedalLevel, piano } from '@/shared/audio';
import { readLegacyState, STORAGE_PREFIX } from '@/shared/lib';

interface PedalState {
  /** выбранное положение педали (сохраняется) */
  pedal: PedalLevel;
  /** педаль временно зажата: пробелом или кнопкой «Держать» */
  holding: boolean;
  setPedal: (pedal: PedalLevel) => void;
}

const legacy = readLegacyState<{ pedal: PedalLevel }>('prefs');

export const usePedal = create<PedalState>()(
  persist(
    (set) => ({
      pedal: legacy.pedal ?? 'off',
      holding: false,
      setPedal: (pedal) => set({ pedal }),
    }),
    { name: `${STORAGE_PREFIX}pedal`, version: 1, partialize: (s) => ({ pedal: s.pedal }) },
  ),
);

/** Положение педали, которое действует прямо сейчас. */
export const effectivePedal = (s: Pick<PedalState, 'pedal' | 'holding'>): PedalLevel => (s.holding ? 'full' : s.pedal);

const holders = new Set<string>();
/** Зажать или отпустить педаль на время. source — кто держит («space», «button»). */
export function holdPedal(source: string, on: boolean): void {
  if (on) holders.add(source);
  else holders.delete(source);
  const holding = holders.size > 0;
  if (usePedal.getState().holding !== holding) usePedal.setState({ holding });
}

export function releasePedalHolds(): void {
  holders.clear();
  if (usePedal.getState().holding) usePedal.setState({ holding: false });
}

piano.setPedal(effectivePedal(usePedal.getState()));
usePedal.subscribe((s) => {
  const level = effectivePedal(s);
  if (piano.pedal !== level) piano.setPedal(level);
});
