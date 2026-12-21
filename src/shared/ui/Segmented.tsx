import type { ReactNode } from 'react';

export interface SegmentedOption<T extends string | number> {
  value: T;
  label: ReactNode;
  icon?: ReactNode;
  title?: string;
}

interface Props<T extends string | number> {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  label?: string;
  className?: string;
  /** на узких экранах оставлять только значки */
  compact?: boolean;
}

/** Переключатель «один из нескольких». */
export function Segmented<T extends string | number>({ options, value, onChange, label, className = '', compact }: Props<T>) {
  return (
    <div className={`seg ${compact ? 'seg-compact' : ''} ${className}`} role="group" aria-label={label}>
      {options.map((option) => (
        <button
          type="button"
          key={String(option.value)}
          data-value={String(option.value)}
          className={option.value === value ? 'sel' : ''}
          aria-pressed={option.value === value}
          title={option.title}
          onClick={() => onChange(option.value)}
        >
          {option.icon}
          <span className="lbl">{option.label}</span>
        </button>
      ))}
    </div>
  );
}
