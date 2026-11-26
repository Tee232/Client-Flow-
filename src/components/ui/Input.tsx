import { Eye, EyeOff } from 'lucide-react';
import { forwardRef, useId, useState, type InputHTMLAttributes } from 'react';
import { cn } from '../../lib/cn';
import { FormField, getFieldControlClasses } from './FormField';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  helperText?: string;
  error?: string;
}

/**
 * Standard text/email/date input with 44px height and accessible label/error wiring.
 */
export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ id, label, helperText, error, required, className, ...props }, ref) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const describedBy = error
      ? `${inputId}-error`
      : helperText
        ? `${inputId}-helper`
        : undefined;

    return (
      <FormField
        id={inputId}
        label={label}
        required={required}
        helperText={helperText}
        error={error}
      >
        <input
          ref={ref}
          id={inputId}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={cn(getFieldControlClasses(Boolean(error)), 'h-[44px]', className)}
          {...props}
        />
      </FormField>
    );
  }
);

Input.displayName = 'Input';

/**
 * Password input with an accessible visibility toggle control.
 */
export const PasswordInput = forwardRef<HTMLInputElement, Omit<InputProps, 'type'>>(
  ({ id, label, helperText, error, required, className, ...props }, ref) => {
    const [visible, setVisible] = useState(false);
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const describedBy = error
      ? `${inputId}-error`
      : helperText
        ? `${inputId}-helper`
        : undefined;

    return (
      <FormField
        id={inputId}
        label={label}
        required={required}
        helperText={helperText}
        error={error}
      >
        <div className="relative flex items-center">
          <input
            ref={ref}
            id={inputId}
            type={visible ? 'text' : 'password'}
            required={required}
            aria-invalid={Boolean(error)}
            aria-describedby={describedBy}
            className={cn(
              getFieldControlClasses(Boolean(error)),
              'h-[44px] pr-11',
              className
            )}
            {...props}
          />
          <button
            type="button"
            onClick={() => setVisible((prev) => !prev)}
            aria-label={visible ? 'Hide password' : 'Show password'}
            aria-pressed={visible}
            className="absolute right-1 inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-xs)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] cursor-pointer"
          >
            {visible ? (
              <EyeOff className="h-[18px] w-[18px]" aria-hidden="true" />
            ) : (
              <Eye className="h-[18px] w-[18px]" aria-hidden="true" />
            )}
          </button>
        </div>
      </FormField>
    );
  }
);

PasswordInput.displayName = 'PasswordInput';
