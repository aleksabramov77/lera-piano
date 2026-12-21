import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { readLegacyState, STORAGE_PREFIX } from '@/shared/lib';

export type BoardTool = 'pen' | 'marker' | 'eraser';
export type BoardBackground = 'white' | 'grid' | 'staff' | 'dark';

/** Линия на доске. Координаты — в долях ширины доски, чтобы рисунок масштабировался. */
export interface Stroke {
  t: BoardTool;
  c: string;
  s: number;
  p: number[];
}

export interface StickyNote {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
}

export interface BoardPage {
  strokes: Stroke[];
  notes: StickyNote[];
  bg: BoardBackground;
}

export const BOARD_COLORS = ['#1a1a1a', '#e03131', '#1971c2', '#2f9e44', '#f08c00', '#9c36b5', '#ffffff'] as const;
export const BOARD_SIZES = [0.0022, 0.005, 0.012] as const;
export const NOTE_COLORS = ['#fff3a3', '#ffc9de', '#c5f6fa', '#d3f9d8', '#e5dbff'] as const;
export const BOARD_BACKGROUNDS: readonly BoardBackground[] = ['white', 'grid', 'staff', 'dark'];
export const BACKGROUND_TITLES: Record<BoardBackground, string> = { white: 'Белая', grid: 'Клетка', staff: 'Нотный стан', dark: 'Тёмная' };

const emptyPage = (): BoardPage => ({ strokes: [], notes: [], bg: 'white' });

interface BoardState {
  pages: BoardPage[];
  page: number;
  tool: BoardTool;
  color: string;
  size: number;
  /** отменённые линии (не сохраняется) */
  redo: Stroke[];
  setTool: (patch: Partial<Pick<BoardState, 'tool' | 'color' | 'size'>>) => void;
  addStroke: (stroke: Stroke) => void;
  undo: () => void;
  redoStroke: () => void;
  clear: () => void;
  setPage: (page: number) => void;
  addPage: () => void;
  deletePage: () => void;
  setBg: (bg: BoardBackground) => void;
  addNote: (note: StickyNote) => void;
  updateNote: (id: string, patch: Partial<StickyNote>) => void;
  removeNote: (id: string) => void;
}

const legacyPrefs = readLegacyState<{ boardTool: BoardTool; boardColor: string; boardSize: number }>('prefs');

export const useBoard = create<BoardState>()(
  persist(
    (set) => {
      const editPage = (edit: (page: BoardPage) => BoardPage) =>
        set((s) => ({ pages: s.pages.map((p, i) => (i === s.page ? edit(p) : p)) }));
      return {
        pages: [emptyPage()],
        page: 0,
        tool: legacyPrefs.boardTool ?? 'pen',
        color: legacyPrefs.boardColor ?? BOARD_COLORS[0],
        size: legacyPrefs.boardSize ?? 1,
        redo: [],
        setTool: (patch) => set(patch),
        addStroke: (stroke) => {
          editPage((p) => ({ ...p, strokes: [...p.strokes, stroke] }));
          set({ redo: [] });
        },
        undo: () =>
          set((s) => {
            const page = s.pages[s.page];
            const last = page?.strokes[page.strokes.length - 1];
            if (!page || !last) return s;
            return {
              redo: [...s.redo, last],
              pages: s.pages.map((p, i) => (i === s.page ? { ...p, strokes: p.strokes.slice(0, -1) } : p)),
            };
          }),
        redoStroke: () =>
          set((s) => {
            const stroke = s.redo[s.redo.length - 1];
            if (!stroke) return s;
            return {
              redo: s.redo.slice(0, -1),
              pages: s.pages.map((p, i) => (i === s.page ? { ...p, strokes: [...p.strokes, stroke] } : p)),
            };
          }),
        clear: () => {
          editPage((p) => ({ ...p, strokes: [], notes: [] }));
          set({ redo: [] });
        },
        setPage: (page) => set((s) => ({ page: Math.max(0, Math.min(s.pages.length - 1, page)), redo: [] })),
        addPage: () => set((s) => ({ pages: [...s.pages, emptyPage()], page: s.pages.length, redo: [] })),
        deletePage: () =>
          set((s) => {
            if (s.pages.length <= 1) return { pages: [emptyPage()], page: 0, redo: [] };
            const pages = s.pages.filter((_, i) => i !== s.page);
            return { pages, page: Math.min(s.page, pages.length - 1), redo: [] };
          }),
        setBg: (bg) => editPage((p) => ({ ...p, bg })),
        addNote: (note) => editPage((p) => ({ ...p, notes: [...p.notes, note] })),
        updateNote: (id, patch) => editPage((p) => ({ ...p, notes: p.notes.map((n) => (n.id === id ? { ...n, ...patch } : n)) })),
        removeNote: (id) => editPage((p) => ({ ...p, notes: p.notes.filter((n) => n.id !== id) })),
      };
    },
    {
      // ключ и поля pages/page — те же, что в версиях до 1.7.0: рисунки учителя сохраняются при обновлении
      name: `${STORAGE_PREFIX}board`,
      version: 1,
      partialize: (s) => ({ pages: s.pages, page: s.page, tool: s.tool, color: s.color, size: s.size }),
    },
  ),
);
