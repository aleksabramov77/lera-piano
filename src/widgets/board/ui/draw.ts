import type { CSSProperties } from 'react';
import type { BoardBackground, Stroke } from '@/entities/board';

/** Рисует линию. Координаты линии — в долях ширины доски, scale — ширина доски в пикселях. */
export function drawStroke(ctx: CanvasRenderingContext2D, stroke: Stroke, scale: number): void {
  const p = stroke.p;
  if (p.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = stroke.c;
  ctx.fillStyle = stroke.c;
  const width = stroke.s * scale;
  ctx.lineWidth = stroke.t === 'marker' ? width * 3 : stroke.t === 'eraser' ? width * 4 : width;
  if (stroke.t === 'marker') ctx.globalAlpha = 0.4;
  ctx.globalCompositeOperation = stroke.t === 'eraser' ? 'destination-out' : 'source-over';
  const at = (i: number) => (p[i] ?? 0) * scale;
  if (p.length === 2) {
    ctx.beginPath();
    ctx.arc(at(0), at(1), ctx.lineWidth / 2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(at(0), at(1));
    for (let i = 2; i < p.length - 2; i += 2) {
      ctx.quadraticCurveTo(at(i), at(i + 1), (at(i) + at(i + 2)) / 2, (at(i + 1) + at(i + 3)) / 2);
    }
    ctx.lineTo(at(p.length - 2), at(p.length - 1));
    ctx.stroke();
  }
  ctx.restore();
}

const staffLines = (stroke: string) =>
  `url("data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 160' preserveAspectRatio='none'>${[40, 56, 72, 88, 104]
      .map((y) => `<line x1='0' x2='100' y1='${y}' y2='${y}' stroke='${stroke}' stroke-width='1.2' vector-effect='non-scaling-stroke'/>`)
      .join('')}</svg>`,
  )}")`;
const STAFF_LINES = staffLines('#555');
const STAFF_LINES_DARK = staffLines('#8fa3b8');

export const DARK_BOARD = '#1b2430';

/** Фон страницы доски. В тёмной теме бумага тёмная, линии клетки и нотного стана светлые. */
export function backgroundStyle(bg: BoardBackground, width: number, darkTheme = false): CSSProperties {
  const paper = darkTheme ? DARK_BOARD : '#fff';
  switch (bg) {
    case 'grid': {
      const cell = Math.max(18, width * 0.03);
      const line = darkTheme ? 'rgba(160,180,205,0.22)' : '#cfd8e3';
      return {
        backgroundColor: paper,
        backgroundImage: `linear-gradient(${line} 1px, transparent 1px), linear-gradient(90deg, ${line} 1px, transparent 1px)`,
        backgroundSize: `${cell}px ${cell}px`,
      };
    }
    case 'staff':
      return {
        backgroundColor: paper,
        backgroundImage: darkTheme ? STAFF_LINES_DARK : STAFF_LINES,
        backgroundSize: `100% ${Math.max(90, width * 0.16)}px`,
      };
    case 'dark':
      return { backgroundColor: DARK_BOARD };
    default:
      return { backgroundColor: paper };
  }
}
