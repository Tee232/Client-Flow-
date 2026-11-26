import { cn } from '../../lib/cn';
import type { ProjectAssignedMember } from '../../types';

export function getMemberInitials(name: string): string {
  const parts = name.split(' ').filter(Boolean);
  if (parts.length === 0) return 'CF';
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export interface MemberAvatarStackProps {
  members: ProjectAssignedMember[];
  maxVisible?: number;
  size?: 'sm' | 'md';
}

/**
 * Displays overlapping assigned member avatars with a +N overflow badge when needed.
 */
export function MemberAvatarStack({
  members,
  maxVisible = 2,
  size = 'sm',
}: MemberAvatarStackProps) {
  if (!members || members.length === 0) {
    return (
      <span className="text-[12px] text-[var(--color-text-muted)]">Unassigned</span>
    );
  }

  const visible = members.slice(0, maxVisible);
  const overflowCount = members.length - visible.length;

  const sizeClass = size === 'sm' ? 'h-7 w-7 text-[10px]' : 'h-8 w-8 text-[11px]';

  return (
    <div
      className="flex items-center -space-x-2"
      aria-label={`Assigned to ${members.map((m) => m.full_name).join(', ')}`}
    >
      {visible.map((member, index) => (
        <span
          key={member.user_id}
          title={`${member.full_name} (${member.role})`}
          className={cn(
            'inline-flex shrink-0 items-center justify-center rounded-full border-2 border-[var(--color-surface)] font-bold',
            sizeClass,
            index % 2 === 0
              ? 'bg-[var(--color-primary-subtle)] text-[var(--color-primary)]'
              : 'bg-[var(--color-accent-subtle)] text-[var(--color-accent-foreground)]'
          )}
        >
          {getMemberInitials(member.full_name)}
        </span>
      ))}

      {overflowCount > 0 && (
        <span
          title={members
            .slice(maxVisible)
            .map((m) => m.full_name)
            .join(', ')}
          className={cn(
            'inline-flex shrink-0 items-center justify-center rounded-full border-2 border-[var(--color-surface)] bg-[var(--color-surface-secondary)] font-bold text-[var(--color-text-secondary)]',
            sizeClass
          )}
        >
          +{overflowCount}
        </span>
      )}
    </div>
  );
}
