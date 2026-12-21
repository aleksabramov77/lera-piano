import { useEffect } from 'react';
import {
  ACCOMP_CODES,
  MELODY_OFFSET,
  pressAccompChord,
  releaseAccompChord,
  releaseAllAccompChords,
  shiftPcOctave,
  usePcKeys,
} from '@/entities/pc-keys';
import { holdPedal } from '@/entities/pedal';
import { useSettings } from '@/entities/settings';
import { patchLayout } from '@/entities/workspace';
import { pressKey, releaseKey } from '@/shared/audio';
import { FIRST_MIDI, LAST_MIDI, octaveOf, whiteIndex } from '@/shared/lib/music';
import { showToast } from '@/shared/ui';

/** Поля, в которых печатают текст: там клавиши не играют. */
function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') return true;
  if (target instanceof HTMLInputElement) return !['range', 'checkbox', 'radio', 'button', 'file'].includes(target.type);
  return false;
}

/** Клавиши, у которых в браузере есть своё действие (назад, прокрутка, быстрый поиск). */
const PREVENT_DEFAULT = new Set(['Backspace', 'Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Quote', 'Slash']);

/**
 * Игра с клавиатуры компьютера: верхний ряд — мелодия, пробел — педаль (пока зажат),
 * ← → — октава, нижний ряд Z…M — аккорды (если включён аккомпанемент).
 */
export function usePcKeyboard(): void {
  useEffect(() => {
    /** код клавиши → нота, которая по ней звучит */
    const held = new Map<string, number>();

    const down = (event: KeyboardEvent) => {
      if (isTyping(event.target)) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const { code } = event;
      const onSlider = event.target instanceof HTMLInputElement;
      if (onSlider && code.startsWith('Arrow')) return; // стрелки двигают ползунок
      if (PREVENT_DEFAULT.has(code)) event.preventDefault();
      if (code === 'Space') {
        holdPedal('space', true);
        return;
      }
      if (event.repeat) return;
      if (code === 'ArrowLeft' || code === 'ArrowRight') {
        const base = shiftPcOctave(code === 'ArrowRight' ? 1 : -1);
        patchLayout({ kscroll: whiteIndex(base + usePcKeys.getState().transpose) });
        showToast(`Клавиатура компьютера: от До${octaveOf(base)}`);
        return;
      }
      const pc = usePcKeys.getState();
      const velocity = useSettings.getState().velocity;
      const offset = MELODY_OFFSET.get(code);
      if (offset !== undefined) {
        const midi = pc.base + offset + pc.transpose;
        if (held.has(code) || midi < FIRST_MIDI || midi > LAST_MIDI) return;
        held.set(code, midi);
        pressKey(midi, velocity);
        return;
      }
      const chordIndex = ACCOMP_CODES.indexOf(code);
      if (chordIndex >= 0 && pc.accomp) pressAccompChord(code, chordIndex, velocity * 0.85);
    };

    const up = (event: KeyboardEvent) => {
      const { code } = event;
      if (code === 'Space') {
        if (isTyping(event.target)) return;
        event.preventDefault(); // иначе пробел «нажмёт» кнопку, на которой стоит фокус
        holdPedal('space', false);
        return;
      }
      const midi = held.get(code);
      if (midi !== undefined) {
        held.delete(code);
        releaseKey(midi);
      }
      releaseAccompChord(code);
    };

    const releaseAll = () => {
      holdPedal('space', false);
      for (const midi of held.values()) releaseKey(midi);
      held.clear();
      releaseAllAccompChords();
    };

    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', releaseAll);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', releaseAll);
      releaseAll();
    };
  }, []);
}
