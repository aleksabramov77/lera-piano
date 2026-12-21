import { chordFingers, chordNotes, parseChord } from '@/shared/lib/music';
import type { Lesson, LessonNote } from '../model/types';
import { parseMelodyText } from './text';

function melody(id: string, title: string, bpm: number, src: string, group = 'Детские'): Lesson {
  const { notes, beats } = parseMelodyText(src);
  return { id, title, group, bpm, notes, beats };
}

const scale = (id: string, title: string, src: string): Lesson => melody(id, title, 90, src, 'Гаммы');

/** Аккорды подряд правой рукой. */
function progression(id: string, title: string, chords: string[], beatsPerChord = 4, bpm = 80): Lesson {
  const notes: LessonNote[] = [];
  chords.forEach((name, index) => {
    const chord = parseChord(name);
    if (!chord) return;
    const midis = chordNotes(chord);
    const fingers = chordFingers(midis.length);
    midis.forEach((midi, i) => {
      notes.push({ midi, start: index * beatsPerChord, dur: beatsPerChord * 0.9, finger: fingers[i], chord: name });
    });
  });
  return { id, title, group: 'Аккорды подряд', bpm, notes, beats: chords.length * beatsPerChord };
}

/** Аккорды двумя руками: левая — бас (мизинец и большой палец), правая — трезвучие. */
function twoHands(id: string, title: string, chords: string[], beatsPerChord = 4, bpm = 70): Lesson {
  const notes: LessonNote[] = [];
  chords.forEach((name, index) => {
    const chord = parseChord(name);
    if (!chord) return;
    const bass = 36 + chord.root;
    for (const [midi, finger] of [
      [bass, 5],
      [bass + 7, 1],
    ] as const) {
      notes.push({ midi, start: index * beatsPerChord, dur: beatsPerChord * 0.9, finger, chord: name, hand: 'L' });
    }
    const midis = chordNotes(chord);
    const fingers = chordFingers(midis.length);
    midis.forEach((midi, i) => {
      notes.push({ midi, start: index * beatsPerChord, dur: beatsPerChord * 0.9, finger: fingers[i], chord: name });
    });
  });
  return { id, title, group: 'Аккорды двумя руками', bpm, notes, beats: chords.length * beatsPerChord };
}

export const BUILTIN_LESSONS: readonly Lesson[] = [
  melody(
    'ode',
    'Ода к радости (Бетховен)',
    100,
    'E4:1 E4:1 F4:1 G4:1 G4:1 F4:1 E4:1 D4:1 C4:1 C4:1 D4:1 E4:1 E4:1.5 D4:0.5 D4:2 E4:1 E4:1 F4:1 G4:1 G4:1 F4:1 E4:1 D4:1 C4:1 C4:1 D4:1 E4:1 D4:1.5 C4:0.5 C4:2',
    'Классика',
  ),
  melody(
    'twinkle',
    'Twinkle, twinkle (Моцарт)',
    100,
    'C4:1 C4:1 G4:1 G4:1 A4:1 A4:1 G4:2 F4:1 F4:1 E4:1 E4:1 D4:1 D4:1 C4:2 G4:1 G4:1 F4:1 F4:1 E4:1 E4:1 D4:2 G4:1 G4:1 F4:1 F4:1 E4:1 E4:1 D4:2 C4:1 C4:1 G4:1 G4:1 A4:1 A4:1 G4:2 F4:1 F4:1 E4:1 E4:1 D4:1 D4:1 C4:2',
  ),
  melody(
    'jingle',
    'Jingle Bells',
    120,
    'E4:1 E4:1 E4:2 E4:1 E4:1 E4:2 E4:1 G4:1 C4:1.5 D4:0.5 E4:4 F4:1 F4:1 F4:1.5 F4:0.5 F4:1 E4:1 E4:1 E4:0.5 E4:0.5 E4:1 D4:1 D4:1 E4:1 D4:2 G4:2',
    'Праздничные',
  ),
  melody(
    'mary',
    'У Мэри был барашек',
    110,
    'E4:1 D4:1 C4:1 D4:1 E4:1 E4:1 E4:2 D4:1 D4:1 D4:2 E4:1 G4:1 G4:2 E4:1 D4:1 C4:1 D4:1 E4:1 E4:1 E4:1 E4:1 D4:1 D4:1 E4:1 D4:1 C4:4',
  ),
  melody(
    'birthday',
    'С днём рождения',
    100,
    'G4:0.75 G4:0.25 A4:1 G4:1 C5:1 B4:2 G4:0.75 G4:0.25 A4:1 G4:1 D5:1 C5:2 G4:0.75 G4:0.25 G5:1 E5:1 C5:1 B4:1 A4:1 F5:0.75 F5:0.25 E5:1 C5:1 D5:1 C5:2',
    'Праздничные',
  ),
  melody(
    'fur-elise',
    'Для Элизы (Бетховен)',
    120,
    'E5:0.5 D#5:0.5 E5:0.5 D#5:0.5 E5:0.5 B4:0.5 D5:0.5 C5:0.5 A4:1 R:0.5 C4:0.5 E4:0.5 A4:0.5 B4:1 R:0.5 E4:0.5 G#4:0.5 B4:0.5 C5:1 R:0.5 E4:0.5 E5:0.5 D#5:0.5 E5:0.5 D#5:0.5 E5:0.5 B4:0.5 D5:0.5 C5:0.5 A4:1 R:0.5 C4:0.5 E4:0.5 A4:0.5 B4:1 R:0.5 E4:0.5 C5:0.5 B4:0.5 A4:2',
    'Классика',
  ),
  melody(
    'turkish',
    'Турецкий марш (Моцарт)',
    130,
    'B4:0.5 A4:0.5 G#4:0.5 A4:0.5 C5:1 R:1 D5:0.5 C5:0.5 B4:0.5 C5:0.5 E5:1 R:1 F5:0.5 E5:0.5 D#5:0.5 E5:0.5 B5:0.5 A5:0.5 G#5:0.5 A5:0.5 B5:0.5 A5:0.5 G#5:0.5 A5:0.5 C6:1 A5:1 C6:1 B5:0.5 A5:0.5 A5:2',
    'Классика',
  ),
  melody(
    'mountain-king',
    'В пещере горного короля (Григ)',
    110,
    'B3:0.5 C#4:0.5 D4:0.5 E4:0.5 F#4:0.5 D4:0.5 F#4:1 F4:0.5 C#4:0.5 F4:1 E4:0.5 C4:0.5 E4:1 B3:0.5 C#4:0.5 D4:0.5 E4:0.5 F#4:0.5 D4:0.5 F#4:0.5 B4:0.5 A4:0.5 F#4:0.5 D4:0.5 F#4:0.5 A4:2',
    'Классика',
  ),
  melody(
    'beethoven5',
    '5-я симфония, тема (Бетховен)',
    100,
    'R:0.5 G4:0.5 G4:0.5 G4:0.5 D#4:3 R:0.5 F4:0.5 F4:0.5 F4:0.5 D4:3',
    'Классика',
  ),
  melody(
    'canon-melody',
    'Канон ре мажор, мелодия (Пахельбель)',
    80,
    'F#5:2 E5:2 D5:2 C#5:2 B4:2 A4:2 B4:2 C#5:2 F#5:2 E5:2 D5:2 C#5:2 B4:2 A4:2 B4:2 C#5:2',
    'Классика',
  ),
  melody(
    'greensleeves',
    'Greensleeves (народная)',
    90,
    'A4:1 C5:2 D5:1 E5:1.5 F5:0.5 E5:1 D5:2 B4:1 G4:1.5 A4:0.5 B4:1 C5:2 A4:1 A4:1.5 G#4:0.5 A4:1 B4:2 G#4:1 E4:3',
    'Классика',
  ),
  melody(
    'amazing-grace',
    'Amazing Grace',
    80,
    'D4:1 G4:2 B4:0.5 G4:0.5 B4:2 A4:1 G4:2 E4:1 D4:2 D4:1 G4:2 B4:0.5 G4:0.5 B4:2 A4:1 D5:3',
    'Классика',
  ),
  melody(
    'silent-night',
    'Тихая ночь (Грубер)',
    80,
    'G4:1.5 A4:0.5 G4:1 E4:3 G4:1.5 A4:0.5 G4:1 E4:3 D5:2 D5:1 B4:3 C5:2 C5:1 G4:3 A4:2 A4:1 C5:1.5 B4:0.5 A4:1 G4:1.5 A4:0.5 G4:1 E4:3 A4:2 A4:1 C5:1.5 B4:0.5 A4:1 G4:1.5 A4:0.5 G4:1 E4:3 D5:2 D5:1 F5:1.5 D5:0.5 B4:1 C5:3 E5:3 C5:1 G4:1 E4:1 G4:1.5 F4:0.5 D4:1 C4:3',
    'Праздничные',
  ),
  melody(
    'merry-christmas',
    'We Wish You a Merry Christmas',
    120,
    'D4:1 G4:1 G4:0.5 A4:0.5 G4:0.5 F#4:0.5 E4:1 E4:1 E4:1 A4:1 A4:0.5 B4:0.5 A4:0.5 G4:0.5 F#4:1 D4:1 D4:1 B4:1 B4:0.5 C5:0.5 B4:0.5 A4:0.5 G4:1 E4:1 D4:0.5 D4:0.5 E4:1 A4:1 F#4:1 G4:2',
    'Праздничные',
  ),
  scale('c-major', 'Гамма До мажор (вверх-вниз)', 'C4:1 D4:1 E4:1 F4:1 G4:1 A4:1 B4:1 C5:2 B4:1 A4:1 G4:1 F4:1 E4:1 D4:1 C4:2'),
  scale('a-minor', 'Гамма Ля минор (натуральная)', 'A3:1 B3:1 C4:1 D4:1 E4:1 F4:1 G4:1 A4:2 G4:1 F4:1 E4:1 D4:1 C4:1 B3:1 A3:2'),
  progression('prog-c', 'C – Am – F – G', ['C', 'Am', 'F', 'G', 'C', 'Am', 'F', 'G']),
  progression('prog-a', 'A – D – E – A', ['A', 'D', 'E', 'A', 'A', 'D', 'E', 'A']),
  progression('prog-em', 'Em – C – G – D', ['Em', 'C', 'G', 'D', 'Em', 'C', 'G', 'D']),
  progression('prog-canon', 'Канон Пахельбеля (аккорды)', ['D', 'A', 'Bm', 'F#m', 'G', 'D', 'G', 'A'], 4, 70),
  progression('prog-blues', 'Блюз: C7 – F7 – G7', ['C7', 'C7', 'F7', 'C7', 'G7', 'F7', 'C7', 'G7']),
  twoHands('2h-c', 'C – Am – F – G (две руки)', ['C', 'Am', 'F', 'G', 'C', 'Am', 'F', 'G']),
  twoHands('2h-pop', 'Am – F – C – G (две руки)', ['Am', 'F', 'C', 'G', 'Am', 'F', 'C', 'G']),
  twoHands('2h-em', 'Em – C – G – D (две руки)', ['Em', 'C', 'G', 'D', 'Em', 'C', 'G', 'D']),
  twoHands('2h-a', 'A – D – E – A (две руки)', ['A', 'D', 'E', 'A', 'A', 'D', 'E', 'A']),
  twoHands('2h-canon', 'Канон Пахельбеля (две руки)', ['D', 'A', 'Bm', 'F#m', 'G', 'D', 'G', 'A'], 4, 60),
  twoHands('2h-dm', 'Dm – G – C – Am (две руки)', ['Dm', 'G', 'C', 'Am', 'Dm', 'G', 'C', 'Am']),
];
