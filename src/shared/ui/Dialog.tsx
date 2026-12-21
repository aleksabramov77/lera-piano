import { type ReactNode, useEffect } from 'react';
import { createPortal } from 'react-dom';

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  /** «drawer» — панель справа, «center» — окно по центру */
  variant?: 'drawer' | 'center';
  className?: string;
  testId?: string;
}

/** Окно поверх приложения: закрывается крестиком, нажатием мимо или Esc. */
export function Dialog({ open, onClose, title, children, variant = 'center', className = '', testId }: Props) {
  useEffect(() => {
    if (!open) return;
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [open, onClose]);
  if (!open) return null;
  return createPortal(
    <div className={`overlay overlay-${variant}`} onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`dialog dialog-${variant} ${className}`} role="dialog" aria-label={title} data-testid={testId}>
        <header className="dialog-head">
          <h2>{title}</h2>
          <button type="button" className="icon-btn ghost dialog-close" aria-label="Закрыть" onClick={onClose}>
            ✕
          </button>
        </header>
        <div className="dialog-body">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
