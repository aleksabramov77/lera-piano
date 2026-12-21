import { type ReactNode, useCallback, useRef, useState } from 'react';
import { Popover } from './Popover';

interface Props {
  icon?: ReactNode;
  label?: ReactNode;
  /** подпись для экранных дикторов и всплывающая подсказка */
  title: string;
  children: ReactNode | ((close: () => void) => ReactNode);
  className?: string;
  popoverClassName?: string;
  testId?: string;
  /** показывать стрелочку «раскрыть» */
  caret?: boolean;
  /** убирать подпись на узких экранах */
  collapseLabel?: boolean;
}

/** Кнопка, открывающая выпадающую панель. */
export function MenuButton({ icon, label, title, children, className = '', popoverClassName, testId, caret, collapseLabel }: Props) {
  const [open, setOpen] = useState(false);
  const anchor = useRef<HTMLButtonElement | null>(null);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <button
        type="button"
        ref={anchor}
        className={`menu-btn ${open ? 'open' : ''} ${className}`}
        aria-label={title}
        aria-expanded={open}
        title={title}
        data-testid={testId}
        onClick={() => setOpen((v) => !v)}
      >
        {icon}
        {label !== undefined && <span className={collapseLabel ? 'lbl' : 'lbl-keep'}>{label}</span>}
        {caret && <span className="caret" aria-hidden="true" />}
      </button>
      <Popover
        open={open}
        onClose={close}
        anchor={anchor}
        title={title}
        className={popoverClassName}
        testId={testId ? `${testId}-panel` : undefined}
      >
        {typeof children === 'function' ? children(close) : children}
      </Popover>
    </>
  );
}
