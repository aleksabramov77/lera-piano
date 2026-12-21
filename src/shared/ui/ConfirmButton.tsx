import { type ReactNode, useEffect, useState } from 'react';

interface Props {
  onConfirm: () => void;
  children: ReactNode;
  ask?: string;
  className?: string;
  'aria-label'?: string;
}

/** Кнопка для опасных действий: срабатывает со второго нажатия. */
export function ConfirmButton({ onConfirm, children, ask = 'Точно? Нажмите ещё раз', className = '', ...rest }: Props) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const timer = window.setTimeout(() => setArmed(false), 3000);
    return () => window.clearTimeout(timer);
  }, [armed]);
  return (
    <button
      type="button"
      className={`${className} ${armed ? 'danger' : ''}`}
      aria-label={rest['aria-label']}
      onClick={() => {
        if (armed) {
          setArmed(false);
          onConfirm();
        } else setArmed(true);
      }}
    >
      {armed ? ask : children}
    </button>
  );
}
