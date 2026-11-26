import { useId } from 'react';
import { cn } from '../../lib/cn';

export interface ToggleProps {
  id?: string;
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
}

/**
 * Accessible switch toggle control with 44px minimum touch target height.
 */
export function Toggle({
  id,
  label,
  description,
  checked,
  onChange,
  disabled = false,
  className,
}: ToggleProps) {
  const generatedId = useId();
  const toggleId = id ?? generatedId;

  return (
    <div
      className={cn(
        'flex min-h-[44px] items-center justify-between gap-4 py-1.5',
        disabled && 'opacity-55',
        className
      )}
    >
      <label
        htmlFor={toggleId}
        className={cn('flex flex-col', disabled ? 'cursor-not-allowed' : 'cursor-pointer')}
      >
        <span className="text-[14px] font-medium text-[var(--color-text-primary)]">{label}</span>
        {description && (
          <span className="text-[12px] text-[var(--color-text-secondary)]">{description}</span>
        )}
      </label>

      <button
        id={toggleId}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative inline-flex h-6 w-11 shrink-0 items-center rounded-[var(--radius-pill)] border transition-colors duration-150',
          disabled ? 'cursor-not-allowed' : 'cursor-pointer',
          checked
            ? 'border-[var(--color-primary)] bg-[var(--color-primary)]'
            : 'border-[var(--color-border)] bg-[var(--color-surface-secondary)]'
        )}
      >
        <span
          className={cn(
            'inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform duration-150',
            checked ? 'translate-x-[22px]' : 'translate-x-[3px]'
          )}
        />
      </button>
    </div>
  );
}
