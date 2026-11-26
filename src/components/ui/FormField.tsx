import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

interface FormFieldProps {
  id: string;
  label: string;
  required?: boolean;
  helperText?: string;
  error?: string;
  className?: string;
  children: ReactNode;
}

/**
 * Shared accessible label, helper text, and error wrapper for form controls.
 */
export function FormField({
  id,
  label,
  required,
  helperText,
  error,
  className,
  children,
}: FormFieldProps) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label
        htmlFor={id}
        className="text-[14px] font-semibold text-[var(--color-text-primary)]"
      >
        {label}
        {required && (
          <span className="ml-1 text-[var(--color-error)]" aria-hidden="true">
            *
          </span>
        )}
      </label>

      {children}

      {error ? (
        <p id={`${id}-error`} role="alert" className="text-[12px] text-[var(--color-error-text)]">
          {error}
        </p>
      ) : (
        helperText && (
          <p id={`${id}-helper`} className="text-[12px] text-[var(--color-text-muted)]">
            {helperText}
          </p>
        )
      )}
    </div>
  );
}

export function getFieldControlClasses(hasError: boolean): string {
  return cn(
    'w-full rounded-[var(--radius-control)] border bg-[var(--color-surface)] px-[12px] text-[14px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)]',
    'transition-[border-color,box-shadow,background-color] duration-150',
    'focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/25',
    'disabled:cursor-not-allowed disabled:bg-[var(--color-surface-secondary)] disabled:opacity-65',
    hasError
      ? 'border-[var(--color-error)] focus:border-[var(--color-error)]'
      : 'border-[var(--color-border)] focus:border-[var(--color-primary)]'
  );
}
