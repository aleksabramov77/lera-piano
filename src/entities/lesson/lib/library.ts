import { create } from 'zustand';
import { GROUP_LIBRARY, type Lesson, type LibraryPiece } from '../model/types';
import { parseMidi } from './midi';

const LIBRARY_PREFIX = 'midi-lib-';
export const libraryLessonId = (pieceId: string): string => LIBRARY_PREFIX + pieceId;
export const isLibraryLessonId = (id: string): boolean => id.startsWith(LIBRARY_PREFIX);

/** Встроенная библиотека MIDI: список пьес из midi/index.json (лежит рядом с приложением, работает без интернета). */
export const useMidiLibrary = create<{ pieces: LibraryPiece[]; status: 'idle' | 'loading' | 'ready' | 'error' }>(() => ({
  pieces: [],
  status: 'idle',
}));

let indexPromise: Promise<LibraryPiece[]> | null = null;
export function loadLibraryIndex(): Promise<LibraryPiece[]> {
  if (indexPromise) return indexPromise;
  useMidiLibrary.setState({ status: 'loading' });
  indexPromise = fetch('./midi/index.json')
    .then((res) => {
      if (!res.ok) throw new Error(String(res.status));
      return res.json() as Promise<{ pieces: LibraryPiece[] }>;
    })
    .then((data) => {
      useMidiLibrary.setState({ pieces: data.pieces, status: 'ready' });
      return data.pieces;
    })
    .catch(() => {
      indexPromise = null;
      useMidiLibrary.setState({ status: 'error' });
      return [];
    });
  return indexPromise;
}

const lessons = new Map<string, Promise<Lesson>>();
/** Загружает и разбирает MIDI-файл пьесы. */
export function loadLibraryLesson(piece: LibraryPiece): Promise<Lesson> {
  const cached = lessons.get(piece.id);
  if (cached) return cached;
  const promise = fetch(`./midi/${piece.file}`)
    .then((res) => {
      if (!res.ok) throw new Error(`Не удалось загрузить «${piece.title}»`);
      return res.arrayBuffer();
    })
    .then((buffer): Lesson => {
      const parsed = parseMidi(buffer);
      return {
        id: libraryLessonId(piece.id),
        title: piece.title,
        subtitle: piece.composer,
        group: GROUP_LIBRARY,
        bpm: piece.bpm || parsed.bpm,
        notes: parsed.notes,
        beats: parsed.beats,
      };
    });
  promise.catch(() => lessons.delete(piece.id));
  lessons.set(piece.id, promise);
  return promise;
}
