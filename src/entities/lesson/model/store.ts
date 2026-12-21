import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { readLegacyState, STORAGE_PREFIX } from '@/shared/lib';
import type { Chord, Inversion } from '@/shared/lib/music';
import { BUILTIN_LESSONS } from '../lib/builtins';
import { isLibraryLessonId, libraryLessonId, loadLibraryIndex, loadLibraryLesson } from '../lib/library';
import { customMelodyToLesson } from '../lib/text';
import type { CustomMelody, Lesson, LibraryPiece, PlayMode } from './types';

const FIRST_LESSON = BUILTIN_LESSONS[0] as Lesson;

// ---------- Мелодии учителя: записанные текстом и открытые из MIDI-файлов ----------

interface MelodiesState {
  custom: CustomMelody[];
  imported: Lesson[];
  addCustom: (melody: CustomMelody) => void;
  addImported: (lesson: Lesson) => void;
  remove: (id: string) => void;
}

const legacyApp = readLegacyState<{ customLessons: CustomMelody[] }>('app');
const legacyMidi = readLegacyState<{ items: Lesson[] }>('midi');

export const useMelodies = create<MelodiesState>()(
  persist(
    (set) => ({
      custom: legacyApp.customLessons ?? [],
      imported: legacyMidi.items ?? [],
      addCustom: (melody) => set((s) => ({ custom: [...s.custom.filter((m) => m.id !== melody.id), melody] })),
      addImported: (lesson) => set((s) => ({ imported: [...s.imported.filter((l) => l.id !== lesson.id), lesson] })),
      remove: (id) => set((s) => ({ custom: s.custom.filter((m) => m.id !== id), imported: s.imported.filter((l) => l.id !== id) })),
    }),
    { name: `${STORAGE_PREFIX}melodies`, version: 1 },
  ),
);

// ---------- Обучение: выбранный аккорд, выбранная мелодия, темп и режим ----------

interface Draft {
  title: string;
  bpm: number;
  src: string;
}

interface LearningState {
  // сохраняется
  chord: Chord;
  inversion: Inversion;
  autoFit: boolean;
  lessonId: string;
  bpm: number;
  playMode: PlayMode;
  loop: boolean;
  fingers: boolean;
  libraryGroup: string;
  draft: Draft;
  // не сохраняется
  lesson: Lesson;
  lessonStatus: 'ready' | 'loading' | 'error';
  playing: boolean;
  /** подсветка клавиш падающими нотами: midi → «now» / «next», через двоеточие палец («now:R3») */
  lit: Record<number, string>;
  resetKey: number;
  set: (patch: Partial<LearningState>) => void;
  setDraft: (patch: Partial<Draft>) => void;
}

interface LegacyLesson {
  chord: Chord;
  inversion: Inversion;
  lessonId: string;
  bpm: number;
  wait: boolean;
  sound: boolean;
  loop: boolean;
}
const legacyLesson = readLegacyState<LegacyLesson>('lesson');
const legacyFingers = readLegacyState<{ show: boolean }>('fingers');

export const useLearning = create<LearningState>()(
  persist(
    (set) => ({
      chord: legacyLesson.chord ?? { root: 9, type: 'maj' },
      inversion: legacyLesson.inversion ?? 'auto',
      autoFit: false,
      lessonId: legacyLesson.lessonId ?? FIRST_LESSON.id,
      bpm: legacyLesson.bpm ?? FIRST_LESSON.bpm,
      playMode: legacyLesson.wait ? 'wait' : legacyLesson.sound === false ? 'self' : 'demo',
      loop: legacyLesson.loop ?? false,
      fingers: legacyFingers.show ?? true,
      libraryGroup: 'Детские',
      draft: { title: '', bpm: 100, src: '' },
      lesson: FIRST_LESSON,
      lessonStatus: 'ready',
      playing: false,
      lit: {},
      resetKey: 0,
      set: (patch) => set(patch),
      setDraft: (patch) => set((s) => ({ draft: { ...s.draft, ...patch } })),
    }),
    {
      name: `${STORAGE_PREFIX}learning`,
      version: 1,
      partialize: (s) => ({
        chord: s.chord,
        inversion: s.inversion,
        autoFit: s.autoFit,
        lessonId: s.lessonId,
        bpm: s.bpm,
        playMode: s.playMode,
        loop: s.loop,
        fingers: s.fingers,
        libraryGroup: s.libraryGroup,
        draft: s.draft,
      }),
    },
  ),
);

/** Выбрать мелодию: падающие ноты начинаются сначала, темп берётся из мелодии. */
export function selectLesson(lesson: Lesson, keepTempo = false): void {
  const s = useLearning.getState();
  s.set({
    lesson,
    lessonId: lesson.id,
    lessonStatus: 'ready',
    bpm: keepTempo ? s.bpm : lesson.bpm,
    playing: false,
    resetKey: s.resetKey + 1,
  });
}

/** Выбрать пьесу из встроенной библиотеки MIDI (файл подгружается). */
export async function selectLibraryPiece(piece: LibraryPiece, keepTempo = false): Promise<void> {
  const id = libraryLessonId(piece.id);
  useLearning.getState().set({ lessonId: id, lessonStatus: 'loading', playing: false });
  try {
    const lesson = await loadLibraryLesson(piece);
    if (useLearning.getState().lessonId === id) selectLesson(lesson, keepTempo);
  } catch {
    if (useLearning.getState().lessonId === id) useLearning.getState().set({ lessonStatus: 'error' });
  }
}

/** Мелодии, доступные сразу (без загрузки файлов): встроенные и свои. */
export function listLocalLessons(custom: readonly CustomMelody[], imported: readonly Lesson[]): Lesson[] {
  const own: Lesson[] = [];
  for (const melody of custom) {
    try {
      own.push(customMelodyToLesson(melody));
    } catch {
      // мелодия с ошибкой в записи — пропускаем
    }
  }
  return [...BUILTIN_LESSONS, ...own, ...imported];
}

/** После перезагрузки страницы возвращает выбранную в прошлый раз мелодию (темп остаётся сохранённый). */
export async function restoreLesson(): Promise<void> {
  const { lessonId, lesson } = useLearning.getState();
  if (lesson.id === lessonId) return;
  const melodies = useMelodies.getState();
  const local = listLocalLessons(melodies.custom, melodies.imported).find((l) => l.id === lessonId);
  if (local) {
    selectLesson(local, true);
    return;
  }
  if (isLibraryLessonId(lessonId)) {
    const pieces = await loadLibraryIndex();
    const piece = pieces.find((p) => libraryLessonId(p.id) === lessonId);
    if (piece) {
      await selectLibraryPiece(piece, true);
      return;
    }
  }
  selectLesson(FIRST_LESSON);
}
