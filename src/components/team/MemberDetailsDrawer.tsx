import { Badge, Button, Drawer } from '../ui';
import type { WorkspaceMember } from '../../types';
import { Calendar, Mail, Shield, UserCheck, UserX } from 'lucide-react';

interface MemberDetailsDrawerProps {
  member: WorkspaceMember | null;
  open: boolean;
  onClose: () => void;
  isOwner: boolean;
  isSelf: boolean;
  onEdit: (member: WorkspaceMember) => void;
  onToggleStatus: (member: WorkspaceMember) => void;
  onRemove: (member: WorkspaceMember) => void;
}

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CF';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function MemberDetailsDrawer({
  member,
  open,
  onClose,
  isOwner,
  isSelf,
  onEdit,
  onToggleStatus,
  onRemove,
}: MemberDetailsDrawerProps) {
  if (!member) return null;

  const fullName = member.profile?.full_name ?? 'Team Member';
  const email = member.profile?.email ?? '—';
  const status = member.status ?? 'Active';
  const isActive = status === 'Active';
  const canManage = isOwner && !isSelf;

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="Member details"
      description="Workspace membership profile and access status."
      size="md"
      footer={
        isOwner ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {canManage && (
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() => onRemove(member)}
                >
                  Remove member
                </Button>
              )}
            </div>
            <div className="flex items-center gap-2">
              {canManage && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => onToggleStatus(member)}
                >
                  {isActive ? 'Deactivate' : 'Reactivate'}
                </Button>
              )}
              <Button type="button" size="sm" onClick={() => onEdit(member)}>
                Edit member
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex justify-end">
            <Button type="button" variant="secondary" onClick={onClose}>
              Close
            </Button>
          </div>
        )
      }
    >
      <div className="space-y-6">
        <div className="flex items-center gap-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/40 p-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary-subtle)] text-base font-semibold text-[var(--color-primary)]">
            {getInitials(fullName)}
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="truncate text-base font-semibold text-[var(--color-text-primary)]">
                {fullName}
              </h3>
              {isSelf && (
                <Badge tone="neutral" className="text-[11px]">
                  You
                </Badge>
              )}
            </div>
            <p className="truncate text-sm text-[var(--color-text-secondary)]">
              {member.job_title || (member.role === 'Owner' ? 'Workspace Owner' : 'Team Member')}
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Badge tone={member.role === 'Owner' ? 'primary' : 'neutral'}>{member.role}</Badge>
              <Badge tone={isActive ? 'success' : 'warning'}>{status}</Badge>
            </div>
          </div>
        </div>

        <dl className="divide-y divide-[var(--color-border)] rounded-xl border border-[var(--color-border)]">
          <div className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
            <dt className="flex items-center gap-2 text-[var(--color-text-secondary)]">
              <Mail className="h-4 w-4 text-[var(--color-text-muted)]" />
              Email
            </dt>
            <dd className="truncate font-medium text-[var(--color-text-primary)]">{email}</dd>
          </div>

          <div className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
            <dt className="flex items-center gap-2 text-[var(--color-text-secondary)]">
              <Shield className="h-4 w-4 text-[var(--color-text-muted)]" />
              Access role
            </dt>
            <dd className="font-medium text-[var(--color-text-primary)]">
              {member.role === 'Owner' ? 'Workspace Owner' : 'Team Member'}
            </dd>
          </div>

          <div className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
            <dt className="text-[var(--color-text-secondary)]">Professional title</dt>
            <dd className="font-medium text-[var(--color-text-primary)]">
              {member.job_title || '—'}
            </dd>
          </div>

          <div className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
            <dt className="flex items-center gap-2 text-[var(--color-text-secondary)]">
              {isActive ? (
                <UserCheck className="h-4 w-4 text-[var(--color-text-muted)]" />
              ) : (
                <UserX className="h-4 w-4 text-[var(--color-text-muted)]" />
              )}
              Account status
            </dt>
            <dd className="font-medium text-[var(--color-text-primary)]">{status}</dd>
          </div>

          <div className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
            <dt className="flex items-center gap-2 text-[var(--color-text-secondary)]">
              <Calendar className="h-4 w-4 text-[var(--color-text-muted)]" />
              Joined workspace
            </dt>
            <dd className="font-medium text-[var(--color-text-primary)]">
              {new Date(member.created_at).toLocaleDateString()}
            </dd>
          </div>

          {member.invited_by && (
            <div className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
              <dt className="text-[var(--color-text-secondary)]">Added by</dt>
              <dd className="font-medium text-[var(--color-text-primary)]">{member.invited_by}</dd>
            </div>
          )}
        </dl>
      </div>
    </Drawer>
  );
}
