import { create } from 'zustand';
import { piano } from './engine';

/** Какие клавиши сейчас нажаты (пальцем, мышью, клавиатурой компьютера или MIDI-клавиатурой). */
export const usePressedKeys = create<{ pressed: ReadonlySet<number> }>(() => ({ pressed: new Set<number>() }));

const counts = new Map<number, number>();
const publish = () => usePressedKeys.setState({ pressed: new Set(counts.keys()) });

export function pressKey(midi: number, velocity: number): void {
  counts.set(midi, (counts.get(midi) ?? 0) + 1);
  if (counts.get(midi) === 1) piano.noteOn(midi, velocity);
  publish();
}

export function releaseKey(midi: number): void {
  const left = (counts.get(midi) ?? 0) - 1;
  if (left > 0) counts.set(midi, left);
  else {
    counts.delete(midi);
    piano.noteOff(midi);
  }
  publish();
}

export function releaseAllKeys(): void {
  counts.clear();
  piano.stopAll();
  publish();
}

/** Проигрывает ноты: арпеджио (по очереди) или вместе. */
export function playNotes(midis: readonly number[], arpeggio = true): void {
  midis.forEach((midi, index) => {
    const delay = arpeggio ? index * 110 : 0;
    window.setTimeout(() => piano.noteOn(midi, 0.65), delay);
    window.setTimeout(() => piano.noteOff(midi), 1400 + delay);
  });
}
