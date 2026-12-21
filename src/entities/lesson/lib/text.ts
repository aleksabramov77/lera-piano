import { parseNoteName } from '@/shared/lib/music';
import { type CustomMelody, GROUP_MINE, type Lesson, type LessonNote } from '../model/types';

/** Разбирает запись «нота:длительность» через пробел; R — пауза. */
export function parseMelodyText(src: string): { notes: LessonNote[]; beats: number } {
  const notes: LessonNote[] = [];
  let time = 0;
  for (const token of src.trim().split(/\s+/)) {
    const [name = '', length = '1'] = token.split(':');
    const dur = Number(length);
    if (name.toUpperCase() !== 'R') notes.push({ midi: parseNoteName(name), start: time, dur: dur * 0.9 });
    time += dur;
  }
  return { notes, beats: time };
}

export function customMelodyToLesson(melody: CustomMelody): Lesson {
  const { notes, beats } = parseMelodyText(melody.src);
  if (notes.length === 0) throw new Error('Не найдено ни одной ноты');
  if (notes.some((n) => !Number.isFinite(n.dur) || n.dur <= 0)) throw new Error('Неверная длительность ноты');
  return { id: melody.id, title: melody.title, group: GROUP_MINE, bpm: melody.bpm, notes, beats };
}
