import { ArrowRight, Mail, ShieldCheck, UserPlus } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import type { Invitation, Project, WorkspaceMember } from '../../types';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../ui';

function getMemberInitials(name: string): string {
  const parts = name.split(' ').filter(Boolean);
  if (parts.length === 0) return 'CF';
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export interface TeamOversightCardProps {
  members: WorkspaceMember[];
  invitations: Invitation[];
  projects: Project[];
}

/**
 * Owner-only workspace roster and invitation oversight panel on the Dashboard.
 */
export function TeamOversightCard({
  members,
  invitations,
  projects,
}: TeamOversightCardProps) {
  const navigate = useNavigate();

  const pendingInvites = invitations.filter((inv) => inv.status === 'Pending');

  return (
    <Card>
      <CardHeader className="block">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <CardTitle className="whitespace-nowrap">Team overview</CardTitle>
            <Badge tone="neutral">{members.length}</Badge>
          </div>

          <Link
            to="/team"
            className="inline-flex min-h-[32px] items-center gap-1 text-[13px] font-semibold text-[var(--color-primary)] hover:underline whitespace-nowrap"
          >
            <span>Manage</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <CardDescription>Active team allocation and pending invitations.</CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Member roster with active project allocation */}
        <ul className="divide-y divide-[var(--color-border)]">
          {members.slice(0, 4).map((member) => {
            const name = member.profile?.full_name ?? 'Workspace Member';
            const activeAssigned = projects.filter(
              (p) => p.assigned_to === member.user_id && p.status !== 'Completed'
            ).length;

            return (
              <li
                key={member.id}
                className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary-subtle)] text-[11px] font-bold text-[var(--color-primary)]"
                    aria-hidden="true"
                  >
                    {getMemberInitials(name)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-[var(--color-text-primary)]">
                      {name}
                    </p>
                    <p className="text-[11px] text-[var(--color-text-secondary)]">
                      {activeAssigned} active {activeAssigned === 1 ? 'project' : 'projects'}
                    </p>
                  </div>
                </div>

                <Badge
                  tone={member.role === 'Owner' ? 'primary' : 'neutral'}
                  icon={
                    member.role === 'Owner' ? (
                      <ShieldCheck className="h-3 w-3" />
                    ) : undefined
                  }
                >
                  {member.role === 'Owner' ? 'Owner' : 'Member'}
                </Badge>
              </li>
            );
          })}
        </ul>

        {/* Pending invitations status bar + Owner quick invite CTA */}
        <div className="flex flex-col gap-3 rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] p-3">
          <div className="flex items-center justify-between gap-2 text-[12px]">
            <div className="flex items-center gap-2 text-[var(--color-text-secondary)]">
              <Mail className="h-4 w-4 shrink-0 text-[var(--color-primary)]" aria-hidden="true" />
              <span>
                {pendingInvites.length > 0
                  ? `${pendingInvites.length} pending ${
                      pendingInvites.length === 1 ? 'invitation' : 'invitations'
                    }`
                  : 'No pending invitations'}
              </span>
            </div>
            {pendingInvites.length > 0 && (
              <Link
                to="/team"
                className="font-semibold text-[var(--color-primary)] hover:underline"
              >
                Review
              </Link>
            )}
          </div>

          <Button
            variant="outline"
            size="sm"
            leftIcon={<UserPlus className="h-3.5 w-3.5" />}
            onClick={() => navigate('/team/invitations/new')}
            className="w-full"
          >
            Invite member
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
