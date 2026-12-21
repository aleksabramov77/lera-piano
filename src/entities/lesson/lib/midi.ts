import { FIRST_MIDI, LAST_MIDI } from '@/shared/lib/music';
import type { LessonNote } from '../model/types';

export interface ParsedMidi {
  notes: LessonNote[];
  beats: number;
  bpm: number;
}

/**
 * Читает стандартный MIDI-файл (.mid). Барабаны (10-й канал) пропускаются, время переводится в доли.
 * Темп берётся первый из файла. Если ноты лежат ровно на двух дорожках (две руки фортепиано),
 * верхняя по высоте дорожка считается правой рукой, нижняя — левой.
 */
export function parseMidi(buffer: ArrayBuffer): ParsedMidi {
  const view = new DataView(buffer);
  let pos = 0;
  const text = (length: number) => {
    let s = '';
    for (let i = 0; i < length; i++) s += String.fromCharCode(view.getUint8(pos + i));
    pos += length;
    return s;
  };
  const u32 = () => {
    const v = view.getUint32(pos);
    pos += 4;
    return v;
  };
  const u16 = () => {
    const v = view.getUint16(pos);
    pos += 2;
    return v;
  };
  const varLen = () => {
    let v = 0;
    let byte: number;
    do {
      byte = view.getUint8(pos++);
      v = v * 128 + (byte & 127);
    } while (byte & 128);
    return v;
  };

  if (text(4) !== 'MThd') throw new Error('Это не MIDI-файл');
  const headerLength = u32();
  u16(); // формат
  const trackCount = u16();
  const division = u16();
  pos += headerLength - 6;
  if (division & 0x8000) throw new Error('Этот вид MIDI-файла не поддерживается');

  type Raw = LessonNote & { track: number };
  let notes: Raw[] = [];
  let tempo = 0;
  for (let track = 0; track < trackCount && pos + 8 <= view.byteLength; track++) {
    if (text(4) !== 'MTrk') break;
    const length = u32();
    const end = Math.min(pos + length, view.byteLength);
    let tick = 0;
    let running = 0;
    const open = new Map<number, number[]>();
    while (pos < end) {
      tick += varLen();
      let status = view.getUint8(pos);
      if (status & 0x80) {
        pos++;
        if (status < 0xf0) running = status;
      } else status = running;
      if (status === 0xff) {
        const type = view.getUint8(pos++);
        const len = varLen();
        if (type === 0x51 && !tempo) tempo = (view.getUint8(pos) << 16) | (view.getUint8(pos + 1) << 8) | view.getUint8(pos + 2);
        pos += len;
        continue;
      }
      if (status === 0xf0 || status === 0xf7) {
        pos += varLen();
        continue;
      }
      const kind = status & 0xf0;
      const channel = status & 0x0f;
      const a = view.getUint8(pos++);
      const b = kind === 0xc0 || kind === 0xd0 ? 0 : view.getUint8(pos++);
      if (channel === 9) continue; // барабаны
      if (kind === 0x90 && b > 0) {
        const queue = open.get(a) ?? [];
        queue.push(tick);
        open.set(a, queue);
      } else if (kind === 0x80 || kind === 0x90) {
        const started = open.get(a)?.shift();
        if (started !== undefined) {
          notes.push({ midi: a, start: started / division, dur: Math.max(0.1, ((tick - started) / division) * 0.95), track });
        }
      }
    }
    pos = end;
  }

  notes = notes.filter((n) => n.midi >= FIRST_MIDI && n.midi <= LAST_MIDI).sort((a, b) => a.start - b.start);
  const first = notes[0];
  if (!first) throw new Error('В файле не нашлось нот для пианино');
  const offset = first.start;

  // Две дорожки с нотами → две руки.
  const byTrack = new Map<number, { sum: number; count: number }>();
  for (const n of notes) {
    const t = byTrack.get(n.track) ?? { sum: 0, count: 0 };
    t.sum += n.midi;
    t.count++;
    byTrack.set(n.track, t);
  }
  let rightTrack: number | null = null;
  if (byTrack.size === 2) {
    const [a, b] = [...byTrack.entries()].map(([track, t]) => ({ track, mean: t.sum / t.count }));
    if (a && b) rightTrack = a.mean >= b.mean ? a.track : b.track;
  }

  const result: LessonNote[] = notes.map((n) => {
    const note: LessonNote = { midi: n.midi, start: n.start - offset, dur: n.dur };
    if (rightTrack !== null) note.hand = n.track === rightTrack ? 'R' : 'L';
    return note;
  });
  let beats = 0;
  for (const n of result) beats = Math.max(beats, n.start + n.dur);
  return { notes: result, beats, bpm: tempo ? Math.round(60_000_000 / tempo) : 120 };
}
