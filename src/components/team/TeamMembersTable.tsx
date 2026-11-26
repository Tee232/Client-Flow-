import { CheckCircle2, Shield, Trash2 } from 'lucide-react';
import type { WorkspaceMember } from '../../types';
import {
  Badge,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from '../ui';

function getMemberInitials(name: string | undefined): string {
  if (!name) return 'U';
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export interface TeamMembersTableProps {
  members: WorkspaceMember[];
  currentUserId: string | undefined;
  canRemoveMembers: boolean;
  onRequestRemove: (member: WorkspaceMember) => void;
}

/**
 * Displays workspace members, email addresses, roles, and Owner-only removal actions.
 */
export function TeamMembersTable({
  members,
  currentUserId,
  canRemoveMembers,
  onRequestRemove,
}: TeamMembersTableProps) {
  return (
    <TableContainer>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Member</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Role</TableHead>
            <TableHead>Status</TableHead>
            {canRemoveMembers && <TableHead className="text-right">Actions</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {members.map((member) => {
            const fullName = member.profile?.full_name ?? 'Workspace Member';
            const email = member.profile?.email ?? '—';
            const isSelf = member.user_id === currentUserId;
            const isOwner = member.role === 'Owner';

            return (
              <TableRow key={member.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary-subtle)] text-[12px] font-bold text-[var(--color-primary)]"
                      aria-hidden="true"
                    >
                      {getMemberInitials(fullName)}
                    </span>
                    <div className="min-w-0">
                      <span className="font-semibold text-[var(--color-text-primary)]">
                        {fullName}
                      </span>
                      {isSelf && (
                        <span className="ml-2 text-[12px] text-[var(--color-text-muted)]">
                          (You)
                        </span>
                      )}
                    </div>
                  </div>
                </TableCell>

                <TableCell className="text-[var(--color-text-secondary)]">{email}</TableCell>

                <TableCell>
                  <Badge
                    tone={isOwner ? 'primary' : 'neutral'}
                    icon={<Shield className="h-3.5 w-3.5" />}
                  >
                    {isOwner ? 'Workspace Owner' : 'Team Member'}
                  </Badge>
                </TableCell>

                <TableCell>
                  <Badge tone="success" icon={<CheckCircle2 className="h-3.5 w-3.5" />}>
                    Active
                  </Badge>
                </TableCell>

                {canRemoveMembers && (
                  <TableCell className="text-right">
                    {!isOwner && !isSelf ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        leftIcon={<Trash2 className="h-4 w-4" />}
                        onClick={() => onRequestRemove(member)}
                        aria-label={`Remove ${fullName}`}
                        className="text-[var(--color-error-text)] hover:bg-[var(--color-error-bg)]"
                      >
                        Remove
                      </Button>
                    ) : (
                      <span className="text-[12px] text-[var(--color-text-muted)]">—</span>
                    )}
                  </TableCell>
                )}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
