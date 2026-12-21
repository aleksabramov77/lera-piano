export type Hand = 'L' | 'R';

export interface LessonNote {
  midi: number;
  /** начало, в долях (четвертях) от начала мелодии */
  start: number;
  /** длительность, в долях */
  dur: number;
  finger?: number;
  hand?: Hand;
  /** название аккорда, к которому относится нота (для упражнений с аккордами) */
  chord?: string;
}

export interface Lesson {
  id: string;
  title: string;
  group: string;
  bpm: number;
  notes: LessonNote[];
  beats: number;
  /** вторая строка в списке: композитор и т. п. */
  subtitle?: string;
}

/** Мелодия, записанная учителем текстом: «C4:1 D4:1 E4:2». */
export interface CustomMelody {
  id: string;
  title: string;
  bpm: number;
  src: string;
}

/** Как идут падающие ноты. */
export type PlayMode = 'demo' | 'wait' | 'self';

/** Пьеса встроенной библиотеки MIDI (site/midi/index.json). */
export interface LibraryPiece {
  id: string;
  file: string;
  title: string;
  composer: string;
  composerEn: string;
  opus: string;
  typesetter: string;
  licence: string;
  licenceUrl: string;
  source: string;
  midiUrl: string;
  bpm: number;
  notes: number;
}

export const GROUP_MINE = 'Мои мелодии';
export const GROUP_LIBRARY = 'Классика целиком';
/** Порядок разделов в списке мелодий. */
export const LESSON_GROUPS = [
  'Детские',
  'Классика',
  'Праздничные',
  'Гаммы',
  'Аккорды подряд',
  'Аккорды двумя руками',
  GROUP_LIBRARY,
  GROUP_MINE,
] as const;
