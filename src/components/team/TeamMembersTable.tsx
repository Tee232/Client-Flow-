import type { Invitation, WorkspaceMember } from '../../types';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  DropdownMenu,
  EmptyState,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
  type DropdownMenuItem,
} from '../ui';
import { Edit3, Eye, MoreHorizontal, ShieldCheck, ShieldOff, UserX, Users } from 'lucide-react';

interface TeamMembersTableProps {
  members: WorkspaceMember[];
  pendingInvitations: Invitation[];
  totalCount: number;
  currentUserId: string;
  isOwner: boolean;
  onViewMember: (member: WorkspaceMember) => void;
  onEditMember: (member: WorkspaceMember) => void;
  onToggleStatus: (member: WorkspaceMember) => void;
  onRemoveMember: (member: WorkspaceMember) => void;
  onResetFilters?: () => void;
}

function getMemberInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CF';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function TeamMembersTable({
  members,
  pendingInvitations,
  totalCount,
  currentUserId,
  isOwner,
  onViewMember,
  onEditMember,
  onToggleStatus,
  onRemoveMember,
  onResetFilters,
}: TeamMembersTableProps) {
  return (
    <Card>
      <CardHeader className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>Workspace members ({members.length})</CardTitle>
          <CardDescription>
            {members.length === totalCount
              ? 'Active and deactivated workspace members.'
              : `Showing ${members.length} of ${totalCount} workspace members.`}
            {pendingInvitations.length > 0 &&
              ` ${pendingInvitations.length} pending demo invitation${
                pendingInvitations.length === 1 ? '' : 's'
              } shown below; manage them in Invitations.`}
          </CardDescription>
        </div>
      </CardHeader>

      <CardContent>
        {members.length === 0 && pendingInvitations.length === 0 ? (
          <EmptyState
            icon={<Users className="h-5 w-5" />}
            title="No members match your filters"
            description="Try adjusting your search query, role, or status filter."
            action={
              onResetFilters ? (
                <Button type="button" variant="secondary" size="sm" onClick={onResetFilters}>
                  Clear filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <TableContainer>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Member</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Access Role</TableHead>
                  <TableHead>Professional Title</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {members.map((member) => {
                  const fullName = member.profile?.full_name ?? 'Team Member';
                  const email = member.profile?.email ?? '—';
                  const isSelf = member.user_id === currentUserId;
                  const status = member.status ?? 'Active';
                  const isActive = status === 'Active';

                  const menuItems: DropdownMenuItem[] = [
                    {
                      id: 'view',
                      label: 'View',
                      icon: <Eye className="h-4 w-4" />,
                      onSelect: () => onViewMember(member),
                    },
                  ];

                  if (isOwner) {
                    menuItems.push({
                      id: 'edit',
                      label: 'Edit',
                      icon: <Edit3 className="h-4 w-4" />,
                      onSelect: () => onEditMember(member),
                    });
                  }

                  if (isOwner && !isSelf) {
                    menuItems.push(
                      {
                        id: 'status',
                        label: isActive ? 'Deactivate' : 'Reactivate',
                        icon: isActive ? <ShieldOff className="h-4 w-4" /> : <ShieldCheck className="h-4 w-4" />,
                        destructive: isActive,
                        onSelect: () => onToggleStatus(member),
                      },
                      {
                        id: 'remove',
                        label: 'Remove',
                        icon: <UserX className="h-4 w-4" />,
                        destructive: true,
                        onSelect: () => onRemoveMember(member),
                      },
                    );
                  }

                  return (
                    <TableRow
                      key={member.id}
                      onClick={() => onViewMember(member)}
                      className="cursor-pointer transition-colors hover:bg-[var(--color-surface-secondary)]/50"
                    >
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary-subtle)] text-xs font-semibold text-[var(--color-primary)]">
                            {getMemberInitials(fullName)}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-medium text-[var(--color-text-primary)]">
                              {fullName}
                              {isSelf && (
                                <span className="ml-2 text-xs font-normal text-[var(--color-text-muted)]">
                                  (You)
                                </span>
                              )}
                            </p>
                            <p className="truncate text-xs text-[var(--color-text-muted)]">
                              {member.job_title ||
                                `Joined ${new Date(member.created_at).toLocaleDateString()}`}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-[var(--color-text-secondary)]">{email}</TableCell>
                      <TableCell>
                        <Badge tone={member.role === 'Owner' ? 'primary' : 'neutral'}>
                          {member.role === 'Owner' ? 'Workspace Owner' : 'Team Member'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-[var(--color-text-secondary)]">
                        {member.job_title || '—'}
                      </TableCell>
                      <TableCell>
                        <Badge tone={isActive ? 'success' : 'warning'}>{status}</Badge>
                      </TableCell>
                      <TableCell
                        className="text-right"
                        onClick={(e) => {
                          e.stopPropagation();
                        }}
                      >
                        <DropdownMenu
                          trigger={
                            <span className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-control)] border border-transparent text-[var(--color-text-secondary)] hover:border-[var(--color-border)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] transition-colors">
                              <MoreHorizontal className="h-4 w-4" />
                            </span>
                          }
                          triggerLabel={`Actions for ${fullName}`}
                          items={menuItems}
                          align="right"
                        />
                      </TableCell>
                    </TableRow>
                  );
                })}
                {pendingInvitations.map((invitation) => (
                  <TableRow key={`invitation-${invitation.id}`}>
                    <TableCell>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[var(--color-text-primary)]">
                          Pending invitation
                        </p>
                        <p className="truncate text-xs text-[var(--color-text-muted)]">
                          Created {new Date(invitation.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell className="text-[var(--color-text-secondary)]">
                      {invitation.email}
                    </TableCell>
                    <TableCell>
                      <Badge tone="neutral">Team Member</Badge>
                    </TableCell>
                    <TableCell className="text-[var(--color-text-secondary)]">
                      {invitation.job_title || '—'}
                    </TableCell>
                    <TableCell>
                      <Badge tone="warning">Pending</Badge>
                    </TableCell>
                    <TableCell className="text-right text-xs text-[var(--color-text-muted)]">
                      Manage in Invitations
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </CardContent>
    </Card>
  );
}
