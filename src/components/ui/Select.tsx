import { ChevronDown } from 'lucide-react';
import { forwardRef, useId, type SelectHTMLAttributes } from 'react';
import { cn } from '../../lib/cn';
import { FormField, getFieldControlClasses } from './FormField';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  options: SelectOption[];
  placeholder?: string;
  helperText?: string;
  error?: string;
}

/**
 * Styled native select control with 44px height and accessible label/error wiring.
 */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  (
    { id, label, options, placeholder, helperText, error, required, className, ...props },
    ref
  ) => {
    const generatedId = useId();
    const selectId = id ?? generatedId;
    const describedBy = error
      ? `${selectId}-error`
      : helperText
        ? `${selectId}-helper`
        : undefined;

    return (
      <FormField
        id={selectId}
        label={label}
        required={required}
        helperText={helperText}
        error={error}
      >
        <div className="relative flex items-center">
          <select
            ref={ref}
            id={selectId}
            required={required}
            aria-invalid={Boolean(error)}
            aria-describedby={describedBy}
            className={cn(
              getFieldControlClasses(Boolean(error)),
              'h-[44px] appearance-none pr-10 cursor-pointer',
              className
            )}
            {...props}
          >
            {placeholder && (
              <option value="" disabled>
                {placeholder}
              </option>
            )}
            {options.map((option) => (
              <option key={option.value} value={option.value} disabled={option.disabled}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-3 h-[18px] w-[18px] text-[var(--color-text-secondary)]"
            aria-hidden="true"
          />
        </div>
      </FormField>
    );
  }
);

Select.displayName = 'Select';
