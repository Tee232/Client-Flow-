import { X } from 'lucide-react';
import { useEffect, useId, type ReactNode } from 'react';
import { cn } from '../../lib/cn';

export type DrawerSize = 'md' | 'lg' | 'xl';

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  size?: DrawerSize;
  /** Renders the panel as an inset floating sheet (spacing + rounded corners). */
  floating?: boolean;
  children: ReactNode;
  footer?: ReactNode;
}

/**
 * Accessible right-side slide-in drawer supporting Escape and backdrop dismissal.
 */
export function Drawer({
  open,
  onClose,
  title,
  description,
  size = 'md',
  floating = false,
  children,
  footer,
}: DrawerProps) {
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  return (
    <div className={cn('fixed inset-0 z-50 flex justify-end', floating && 'p-4')} role="presentation">
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-[1px] transition-opacity duration-150"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        className={cn(
          'relative z-10 flex w-full flex-col bg-[var(--color-surface)] shadow-[var(--shadow-lg)]',
          floating
            ? 'h-full max-h-full rounded-[16px] border border-[var(--color-border)]'
            : 'h-full border-l border-[var(--color-border)]',
          size === 'md' && 'max-w-[460px]',
          size === 'lg' && 'max-w-[560px]',
          size === 'xl' && 'max-w-[760px] md:min-w-[720px]'
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--color-border)] px-6 py-5">
          <div>
            <h2
              id={titleId}
              className="font-[var(--font-heading)] text-[18px] font-semibold text-[var(--color-text-primary)]"
            >
              {title}
            </h2>
            {description && (
              <p
                id={descriptionId}
                className="mt-1 text-[14px] text-[var(--color-text-secondary)]"
              >
                {description}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-control)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] cursor-pointer"
          >
            <X className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>

        {footer && (
          <div className={cn(
            'flex flex-wrap items-center justify-end gap-2.5 border-t border-[var(--color-border)] bg-[var(--color-surface)] px-6 py-4',
            floating && 'rounded-b-[16px]'
          )}>
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
