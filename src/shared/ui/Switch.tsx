import type { ReactNode } from 'react';

interface Props {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
  hint?: ReactNode;
  testId?: string;
}

/** Выключатель с подписью. */
export function Switch({ checked, onChange, children, hint, testId }: Props) {
  return (
    <label className="switch" data-testid={testId}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="switch-track" aria-hidden="true" />
      <span className="switch-text">
        {children}
        {hint && <small>{hint}</small>}
      </span>
    </label>
  );
}
