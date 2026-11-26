import { Loader2 } from 'lucide-react';
import { cn } from '../../lib/cn';

export function Spinner({
  size = 'md',
  className,
}: {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const sizeClass = size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-7 w-7' : 'h-5 w-5';
  return (
    <Loader2
      className={cn('animate-spin text-[var(--color-primary)]', sizeClass, className)}
      aria-hidden="true"
    />
  );
}

/**
 * Centred loading indicator with accessible status announcement.
 */
export function LoadingState({
  label = 'Loading...',
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'flex flex-col items-center justify-center gap-3 rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center',
        className
      )}
    >
      <Spinner size="lg" />
      <p className="text-[14px] text-[var(--color-text-secondary)]">{label}</p>
    </div>
  );
}
