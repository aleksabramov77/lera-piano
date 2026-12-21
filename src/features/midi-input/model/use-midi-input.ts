import { useEffect } from 'react';
import { usePcKeys } from '@/entities/pc-keys';
import { usePedal } from '@/entities/pedal';
import { pressKey, releaseAllKeys, releaseKey } from '@/shared/audio';
import { FIRST_MIDI, LAST_MIDI } from '@/shared/lib/music';

/** Подключённая MIDI-клавиатура: ноты и педаль (контроллер 64). */
export function useMidiInput(enabled: boolean): void {
  useEffect(() => {
    if (!enabled || !('requestMIDIAccess' in navigator)) return;
    let cancelled = false;
    let cleanup: (() => void) | null = null;
    const held = new Map<number, number>();
    navigator
      .requestMIDIAccess()
      .then((access) => {
        if (cancelled) return;
        const attach = () => {
          for (const input of access.inputs.values()) {
            input.onmidimessage = (event) => {
              const data = event.data;
              if (!data || data.length < 2) return;
              const kind = (data[0] ?? 0) & 0xf0;
              const a = data[1] ?? 0;
              const b = data[2] ?? 0;
              if (kind === 0x90 && b > 0) {
                const midi = a + usePcKeys.getState().transpose;
                if (held.has(a) || midi < FIRST_MIDI || midi > LAST_MIDI) return;
                held.set(a, midi);
                pressKey(midi, b / 127);
              } else if (kind === 0x80 || (kind === 0x90 && b === 0)) {
                const midi = held.get(a);
                if (midi === undefined) return;
                held.delete(a);
                releaseKey(midi);
              } else if (kind === 0xb0 && a === 64) {
                usePedal.getState().setPedal(b >= 90 ? 'full' : b >= 30 ? 'half' : 'off');
              }
            };
          }
        };
        attach();
        access.onstatechange = attach;
        cleanup = () => {
          access.onstatechange = null;
          for (const input of access.inputs.values()) input.onmidimessage = null;
        };
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      cleanup?.();
      if (held.size) releaseAllKeys();
    };
  }, [enabled]);
}
