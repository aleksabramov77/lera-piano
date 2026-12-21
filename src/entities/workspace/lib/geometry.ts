import { clamp, type FracRect, type Size } from '@/shared/lib';
import { WHITE_COUNT } from '@/shared/lib/music';

/** Расположение клавиатуры и доски для одной ориентации экрана. Всё в долях рабочей области. */
export interface Layout {
  kb: FracRect;
  /** ширина белой клавиши, доля ширины области */
  kz: number;
  /** номер первой видимой белой клавиши */
  kscroll: number;
  board: FracRect;
  boardOpen: boolean;
  boardFull: boolean;
}

export type Orientation = 'landscape' | 'portrait';

export const DEFAULT_LAYOUTS: Record<Orientation, Layout> = {
  landscape: {
    kb: { x: 0.005, y: 0.6, w: 0.99, h: 0.38 },
    kz: 1 / 30,
    kscroll: 16,
    board: { x: 0.02, y: 0.015, w: 0.96, h: 0.56 },
    boardOpen: true,
    boardFull: false,
  },
  portrait: {
    kb: { x: 0.005, y: 0.72, w: 0.99, h: 0.26 },
    kz: 1 / 16,
    kscroll: 16,
    board: { x: 0.02, y: 0.015, w: 0.96, h: 0.67 },
    boardOpen: true,
    boardFull: false,
  },
};

export const orientationOf = (area: Size): Orientation => (area.w >= area.h ? 'landscape' : 'portrait');

/** Клавиатура в пикселях. */
export interface KeyboardView {
  keyW: number;
  frameX: number;
  frameY: number;
  frameW: number;
  frameH: number;
  /** высота полосы октав над клавишами */
  stripH: number;
  keysH: number;
  /** сколько белых клавиш видно */
  shown: number;
  maxScroll: number;
  scroll: number;
  vpLeft: number;
  vpW: number;
}

/** Считает положение клавиатуры. Клавиши всегда заполняют рамку целиком: ширина клавиши подгоняется под целое число клавиш. */
export function computeKeyboardView(layout: Layout, area: Size, rem: number): KeyboardView {
  const frameW = layout.kb.w * area.w;
  const frameH = Math.max(layout.kb.h * area.h, Math.min(area.h * 0.85, 11 * rem));
  const wanted = Math.max(3, layout.kz * area.w);
  const stripH = 2.6 * rem;
  const shown = clamp(Math.floor(frameW / wanted), 1, WHITE_COUNT);
  const maxScroll = WHITE_COUNT - shown;
  const keyW = frameW / shown;
  return {
    keyW,
    frameX: layout.kb.x * area.w,
    frameY: clamp(layout.kb.y * area.h, 0, Math.max(0, area.h - frameH)),
    frameW,
    frameH,
    stripH,
    keysH: Math.max(40, frameH - stripH),
    shown,
    maxScroll,
    scroll: clamp(Math.round(layout.kscroll), 0, maxScroll),
    vpLeft: (frameW - shown * keyW) / 2,
    vpW: shown * keyW,
  };
}
