import type { Invitation, WorkspaceMember } from '../../types';
import { Card, CardContent } from '../ui';
import { Mail, ShieldCheck, UserCheck, Users } from 'lucide-react';

interface TeamSummaryCardsProps {
  members: WorkspaceMember[];
  invitations: Invitation[];
  isOwner: boolean;
}

export function TeamSummaryCards({ members, invitations, isOwner }: TeamSummaryCardsProps) {
  const totalMembers = members.length;
  const ownerCount = members.filter((m) => m.role === 'Owner').length;
  const activeCount = members.filter((m) => (m.status ?? 'Active') === 'Active').length;
  const pendingInvitationsCount = invitations.filter((inv) => inv.status === 'Pending').length;

  const cards = [
    {
      label: 'Total members',
      value: totalMembers,
      helper: `${activeCount} active in workspace`,
      icon: Users,
      accentClass: 'bg-[var(--color-primary-subtle)] text-[var(--color-primary)]',
    },
    {
      label: 'Workspace owners',
      value: ownerCount,
      helper: 'Full administrative access',
      icon: ShieldCheck,
      accentClass: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    },
    {
      label: 'Active members',
      value: activeCount,
      helper: `${totalMembers - activeCount} deactivated`,
      icon: UserCheck,
      accentClass: 'bg-sky-500/10 text-sky-600 dark:text-sky-400',
    },
    {
      label: 'Pending invitations',
      value: isOwner ? pendingInvitationsCount : 'Restricted',
      helper: isOwner ? 'Demo invitations; no email sent' : 'Visible to owners only',
      icon: Mail,
      accentClass: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <Card key={card.label} className="border-[var(--color-border)]">
            <CardContent className="flex items-start justify-between gap-3 p-5">
              <div className="min-w-0 space-y-1">
                <p className="text-xs font-medium uppercase tracking-wide text-[var(--color-text-muted)]">
                  {card.label}
                </p>
                <p className="text-2xl font-semibold tracking-tight text-[var(--color-text-primary)]">
                  {card.value}
                </p>
                <p className="text-xs text-[var(--color-text-secondary)]">{card.helper}</p>
              </div>
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${card.accentClass}`}
                aria-hidden="true"
              >
                <Icon className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
