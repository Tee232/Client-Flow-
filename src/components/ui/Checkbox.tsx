import { Check } from 'lucide-react';
import { forwardRef, useId, type InputHTMLAttributes } from 'react';
import { cn } from '../../lib/cn';

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string;
  description?: string;
}

/**
 * Accessible checkbox control with 44px minimum touch target.
 */
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  ({ id, label, description, className, checked, disabled, ...props }, ref) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;

    return (
      <label
        htmlFor={inputId}
        className={cn(
          'inline-flex min-h-[44px] items-start gap-3 py-2 cursor-pointer select-none',
          disabled && 'cursor-not-allowed opacity-55',
          className
        )}
      >
        <span className="relative mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center">
          <input
            ref={ref}
            id={inputId}
            type="checkbox"
            checked={checked}
            disabled={disabled}
            className="peer sr-only"
            {...props}
          />
          <span
            className={cn(
              'flex h-5 w-5 items-center justify-center rounded-[var(--radius-xs)] border transition-colors duration-150 peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--color-primary)]/40',
              checked
                ? 'border-[var(--color-primary)] bg-[var(--color-primary)]'
                : 'border-[var(--color-border)] bg-[var(--color-surface)]'
            )}
          />
          <Check
            className={cn(
              'pointer-events-none absolute h-3.5 w-3.5 text-white transition-opacity duration-150',
              checked ? 'opacity-100' : 'opacity-0'
            )}
            strokeWidth={2.5}
            aria-hidden="true"
          />
        </span>

        <span className="flex flex-col">
          <span className="text-[14px] font-medium text-[var(--color-text-primary)]">{label}</span>
          {description && (
            <span className="text-[12px] text-[var(--color-text-secondary)]">{description}</span>
          )}
        </span>
      </label>
    );
  }
);

Checkbox.displayName = 'Checkbox';
