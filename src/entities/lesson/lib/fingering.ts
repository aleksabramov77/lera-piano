import { whiteIndex } from '@/shared/lib/music';
import type { Hand, Lesson, LessonNote } from '../model/types';

type FingeredNote = LessonNote & { hand: Hand };
const cache = new WeakMap<Lesson, Lesson>();

/**
 * Расставляет руки и пальцы там, где они не заданы.
 * Рука: если не указана — в MIDI-файлах ноты ниже «до» первой октавы идут в левую, остальные в правую;
 * во встроенных мелодиях всё играет правая. Пальцы: рука ставится в «позицию» из пяти соседних
 * белых клавиш и остаётся в ней, пока мелодия не выйдет за её пределы.
 */
export function withFingering(lesson: Lesson): Lesson {
  const cached = cache.get(lesson);
  if (cached) return cached;
  const fromMidi = lesson.id.startsWith('midi-');
  const notes: FingeredNote[] = lesson.notes.map((n) => ({
    ...n,
    hand: n.hand ?? (n.finger || !fromMidi ? 'R' : n.midi < 60 ? 'L' : 'R'),
  }));

  for (const hand of ['L', 'R'] as const) {
    const todo = notes.filter((n) => n.hand === hand && !n.finger).sort((a, b) => a.start - b.start || a.midi - b.midi);
    const groups: FingeredNote[][] = [];
    for (const note of todo) {
      const last = groups[groups.length - 1];
      if (last?.[0] && Math.abs(last[0].start - note.start) < 1e-6) last.push(note);
      else groups.push([note]);
    }
    let anchor: number | null = null;
    for (let k = 0; k < groups.length; k++) {
      const group = groups[k] as FingeredNote[];
      if (group.length > 1) {
        const whites = group.map((n) => whiteIndex(n.midi));
        const span = (whites[whites.length - 1] ?? 0) - (whites[0] ?? 0);
        let fingers: number[];
        if (group.length === 2) fingers = span >= 4 ? [1, 5] : span >= 2 ? [1, 3] : [1, 2];
        else if (group.length === 3) fingers = [1, 3, 5];
        else if (group.length === 4) fingers = [1, 2, 3, 5];
        else fingers = [1, 2, 3, 4, 5];
        group.forEach((note, i) => {
          const index = hand === 'R' ? Math.min(i, fingers.length - 1) : Math.min(group.length - 1 - i, fingers.length - 1);
          note.finger = fingers[index];
        });
        anchor = null;
        continue;
      }
      const note = group[0] as FingeredNote;
      const white = whiteIndex(note.midi);
      if (anchor === null || white < anchor || white > anchor + 4) {
        let low = white;
        let high = white;
        for (let j = k + 1; j < groups.length && j < k + 12; j++) {
          const next = groups[j] as FingeredNote[];
          if (next.length !== 1) break;
          const x = whiteIndex((next[0] as FingeredNote).midi);
          const l = Math.min(low, x);
          const h = Math.max(high, x);
          if (h - l > 4) break;
          low = l;
          high = h;
        }
        anchor = low;
      }
      const offset = Math.max(0, Math.min(4, white - anchor));
      note.finger = hand === 'R' ? offset + 1 : 5 - offset;
    }
  }
  const result: Lesson = { ...lesson, notes };
  cache.set(lesson, result);
  return result;
}
