import { type PointerEvent as ReactPointerEvent, useCallback } from 'react';
import { clamp } from './math';
import type { Size } from './use-element-size';

/** Прямоугольник в долях рабочей области (0…1). */
export interface FracRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Перетаскивание («move») и изменение размера («resize») прямоугольника, заданного в долях области.
 * Возвращает фабрику обработчиков pointerdown.
 */
export function useDragRect(rect: FracRect, area: Size, onChange: (rect: FracRect) => void, onStart: () => void, minW = 0.12, minH = 0.12) {
  return useCallback(
    (kind: 'move' | 'resize') => (event: ReactPointerEvent<HTMLElement>) => {
      if (area.w === 0 || area.h === 0) return;
      event.preventDefault();
      event.stopPropagation();
      onStart();
      const target = event.currentTarget;
      target.setPointerCapture(event.pointerId);
      const startX = event.clientX;
      const startY = event.clientY;
      const start = { ...rect };
      const move = (e: PointerEvent) => {
        const dx = (e.clientX - startX) / area.w;
        const dy = (e.clientY - startY) / area.h;
        onChange(
          kind === 'move'
            ? { ...start, x: clamp(start.x + dx, 0, 1 - start.w), y: clamp(start.y + dy, 0, 1 - start.h) }
            : { ...start, w: clamp(start.w + dx, minW, 1 - start.x), h: clamp(start.h + dy, minH, 1 - start.y) },
        );
      };
      const stop = () => {
        target.removeEventListener('pointermove', move);
        target.removeEventListener('pointerup', stop);
        target.removeEventListener('pointercancel', stop);
      };
      target.addEventListener('pointermove', move);
      target.addEventListener('pointerup', stop);
      target.addEventListener('pointercancel', stop);
    },
    [rect, area, onChange, onStart, minW, minH],
  );
}
