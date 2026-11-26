import {
  AlertCircle,
  Ban,
  CheckCircle2,
  CircleDot,
  Clock,
  Eye,
  Info,
  PauseCircle,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';
import type { InvitationStatus, ProjectStatus } from '../../types';

export type BadgeTone = 'neutral' | 'primary' | 'accent' | 'success' | 'warning' | 'error' | 'info';

export interface BadgeProps {
  tone?: BadgeTone;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral:
    'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] border-[var(--color-border)]',
  primary:
    'bg-[var(--color-primary-subtle)] text-[var(--color-primary)] border-transparent',
  accent:
    'bg-[var(--color-accent-subtle)] text-[var(--color-accent-foreground)] border-transparent',
  success:
    'bg-[var(--color-success-bg)] text-[var(--color-success-text)] border-transparent',
  warning:
    'bg-[var(--color-warning-bg)] text-[var(--color-warning-text)] border-transparent',
  error:
    'bg-[var(--color-error-bg)] text-[var(--color-error-text)] border-transparent',
  info:
    'bg-[var(--color-info-bg)] text-[var(--color-info-text)] border-transparent',
};

/**
 * Compact pill badge pairing semantic background/text tokens with an optional icon.
 */
export function Badge({ tone = 'neutral', icon, children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border px-2.5 py-0.5 text-[12px] font-semibold leading-5 whitespace-nowrap',
        TONE_CLASSES[tone],
        className
      )}
    >
      {icon && (
        <span className="inline-flex shrink-0" aria-hidden="true">
          {icon}
        </span>
      )}
      <span>{children}</span>
    </span>
  );
}

export type ClientFlowStatus = ProjectStatus | InvitationStatus | 'Overdue';

const STATUS_CONFIG: Record<ClientFlowStatus, { tone: BadgeTone; icon: ReactNode }> = {
  'Not started': {
    tone: 'neutral',
    icon: <CircleDot className="h-3.5 w-3.5" />,
  },
  'In progress': {
    tone: 'info',
    icon: <Info className="h-3.5 w-3.5" />,
  },
  'In review': {
    tone: 'primary',
    icon: <Eye className="h-3.5 w-3.5" />,
  },
  Completed: {
    tone: 'success',
    icon: <CheckCircle2 className="h-3.5 w-3.5" />,
  },
  'On hold': {
    tone: 'warning',
    icon: <PauseCircle className="h-3.5 w-3.5" />,
  },
  Pending: {
    tone: 'warning',
    icon: <Clock className="h-3.5 w-3.5" />,
  },
  Accepted: {
    tone: 'success',
    icon: <CheckCircle2 className="h-3.5 w-3.5" />,
  },
  Expired: {
    tone: 'neutral',
    icon: <Clock className="h-3.5 w-3.5" />,
  },
  Revoked: {
    tone: 'error',
    icon: <Ban className="h-3.5 w-3.5" />,
  },
  Overdue: {
    tone: 'error',
    icon: <AlertCircle className="h-3.5 w-3.5" />,
  },
};

/**
 * Domain status badge combining a semantic tone and icon so status never relies on colour alone.
 */
export function StatusBadge({
  status,
  className,
}: {
  status: ClientFlowStatus;
  className?: string;
}) {
  const config = STATUS_CONFIG[status];
  return (
    <Badge tone={config.tone} icon={config.icon} className={className}>
      {status}
    </Badge>
  );
}
