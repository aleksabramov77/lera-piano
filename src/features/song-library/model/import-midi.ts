import { GROUP_MINE, type Lesson, parseMidi, selectLesson, useMelodies } from '@/entities/lesson';

const MAX_NOTES = 4000;

/** Открывает .mid файл с компьютера или флешки, сохраняет его в «Мои мелодии» и выбирает. */
export async function importMidiFile(file: File): Promise<Lesson> {
  const parsed = parseMidi(await file.arrayBuffer());
  if (parsed.notes.length > MAX_NOTES) throw new Error(`Слишком длинный файл: ${parsed.notes.length} нот (можно до ${MAX_NOTES})`);
  const lesson: Lesson = {
    id: `midi-${Date.now()}`,
    title: file.name.replace(/\.midi?$/i, ''),
    group: GROUP_MINE,
    bpm: parsed.bpm,
    notes: parsed.notes,
    beats: parsed.beats,
  };
  try {
    useMelodies.getState().addImported(lesson);
  } catch {
    useMelodies.getState().remove(lesson.id);
    throw new Error('Не хватило места в браузере для этого файла');
  }
  selectLesson(lesson);
  return lesson;
}
