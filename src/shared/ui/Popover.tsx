import { type ReactNode, type RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

interface Props {
  open: boolean;
  onClose: () => void;
  anchor: RefObject<HTMLElement | null>;
  children: ReactNode;
  title?: string;
  className?: string;
  testId?: string;
}

/**
 * Выпадающая панель под кнопкой. Остаётся открытой, пока в ней работают; закрывается нажатием мимо,
 * клавишей Esc или кнопкой «✕». Игра на клавишах пианино панель не закрывает.
 */
export function Popover({ open, onClose, anchor, children, title, className = '', testId }: Props) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [pos, setPos] = useState<{ left: number; top: number; maxHeight: number } | null>(null);

  useLayoutEffect(() => {
    if (!open) {
      setPos(null);
      return;
    }
    const place = () => {
      const a = anchor.current?.getBoundingClientRect();
      const el = ref.current;
      if (!a || !el) return;
      const margin = 8;
      const width = el.offsetWidth;
      const left = Math.max(margin, Math.min(a.left, window.innerWidth - width - margin));
      const top = a.bottom + 6;
      setPos({ left, top, maxHeight: Math.max(160, window.innerHeight - top - margin) });
    };
    place();
    const observer = new ResizeObserver(place);
    if (ref.current) observer.observe(ref.current);
    window.addEventListener('resize', place);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', place);
    };
  }, [open, anchor]);

  useEffect(() => {
    if (!open) return;
    const down = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (!target) return;
      if (ref.current?.contains(target) || anchor.current?.contains(target)) return;
      if (target.closest('.kb-frame, .popover, .app-version, .changelog')) return;
      onClose();
    };
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('pointerdown', down, true);
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('pointerdown', down, true);
      window.removeEventListener('keydown', key);
    };
  }, [open, onClose, anchor]);

  if (!open) return null;
  return createPortal(
    <div
      ref={ref}
      className={`popover ${className}`}
      data-testid={testId}
      role="dialog"
      aria-label={title}
      style={{ left: pos?.left ?? 0, top: pos?.top ?? 0, maxHeight: pos?.maxHeight, visibility: pos ? 'visible' : 'hidden' }}
    >
      {title && (
        <div className="popover-head">
          <strong>{title}</strong>
          <button type="button" className="icon-btn ghost" aria-label="Закрыть" onClick={onClose}>
            ✕
          </button>
        </div>
      )}
      {children}
    </div>,
    document.body,
  );
}
