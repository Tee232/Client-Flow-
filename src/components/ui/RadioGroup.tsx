import { useId } from 'react';
import { cn } from '../../lib/cn';

export interface RadioOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface RadioGroupProps {
  name?: string;
  label: string;
  options: RadioOption[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

/**
 * Accessible radio button group with consistent spacing and touch targets.
 */
export function RadioGroup({
  name,
  label,
  options,
  value,
  onChange,
  className,
}: RadioGroupProps) {
  const generatedName = useId();
  const groupName = name ?? generatedName;

  return (
    <fieldset className={cn('flex flex-col gap-1', className)}>
      <legend className="mb-1 text-[14px] font-semibold text-[var(--color-text-primary)]">
        {label}
      </legend>
      {options.map((option) => {
        const checked = value === option.value;
        return (
          <label
            key={option.value}
            className={cn(
              'inline-flex min-h-[44px] items-start gap-3 py-2 cursor-pointer select-none',
              option.disabled && 'cursor-not-allowed opacity-55'
            )}
          >
            <input
              type="radio"
              name={groupName}
              value={option.value}
              checked={checked}
              disabled={option.disabled}
              onChange={() => onChange(option.value)}
              className="peer sr-only"
            />
            <span
              className={cn(
                'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border bg-[var(--color-surface)] transition-colors duration-150',
                'peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--color-primary)]/40',
                checked ? 'border-[var(--color-primary)]' : 'border-[var(--color-border)]'
              )}
            >
              <span
                className={cn(
                  'h-2.5 w-2.5 rounded-full bg-[var(--color-primary)] transition-transform duration-150',
                  checked ? 'scale-100' : 'scale-0'
                )}
              />
            </span>
            <span className="flex flex-col">
              <span className="text-[14px] font-medium text-[var(--color-text-primary)]">
                {option.label}
              </span>
              {option.description && (
                <span className="text-[12px] text-[var(--color-text-secondary)]">
                  {option.description}
                </span>
              )}
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}
