import { useMemo, useState } from 'react';
import type { Invitation, InvitationStatus } from '../../types';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Select,
  StatusBadge,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from '../ui';
import { Mail } from 'lucide-react';

interface InvitationsCardProps {
  invitations: Invitation[];
  onRevoke: (invitation: Invitation) => void;
  onResend: (invitation: Invitation) => void;
  resendingId?: string | null;
}

const INVITATION_FILTER_OPTIONS = [
  { label: 'All statuses', value: 'All' },
  { label: 'Pending', value: 'Pending' },
  { label: 'Accepted', value: 'Accepted' },
  { label: 'Expired', value: 'Expired' },
  { label: 'Revoked', value: 'Revoked' },
];

export function InvitationsCard({
  invitations,
  onRevoke,
  onResend,
  resendingId,
}: InvitationsCardProps) {
  const [statusFilter, setStatusFilter] = useState<'All' | InvitationStatus>('All');

  const filteredInvitations = useMemo(() => {
    if (statusFilter === 'All') return invitations;
    return invitations.filter((inv) => inv.status === statusFilter);
  }, [invitations, statusFilter]);

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>Invitations ({invitations.length})</CardTitle>
          <CardDescription>
            Demo invitations are stored in this browser only. They are not emailed or saved in
            Supabase. Renew or revoke them here.
          </CardDescription>
        </div>
        <div className="w-full sm:w-48">
          <Select
            label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | InvitationStatus)}
            options={INVITATION_FILTER_OPTIONS}
          />
        </div>
      </CardHeader>

      <CardContent>
        {filteredInvitations.length === 0 ? (
          <EmptyState
            icon={<Mail className="h-5 w-5" />}
            title={
              statusFilter === 'All'
                ? 'No demo invitations created yet'
                : `No ${statusFilter.toLowerCase()} invitations`
            }
            description={
              statusFilter === 'All'
                ? 'Create a demo invitation to add a Pending row here. No email will be sent.'
                : 'Try selecting a different invitation status filter.'
            }
          />
        ) : (
          <TableContainer>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invitee email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Expires</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredInvitations.map((inv) => {
                  const canResend = inv.status === 'Pending' || inv.status === 'Expired';
                  const canRevoke = inv.status === 'Pending';

                  return (
                    <TableRow key={inv.id}>
                      <TableCell className="font-medium text-[var(--color-text-primary)]">
                        {inv.email}
                      </TableCell>
                      <TableCell>{inv.role}</TableCell>
                      <TableCell>
                        <StatusBadge status={inv.status} />
                      </TableCell>
                      <TableCell className="text-[var(--color-text-secondary)]">
                        {new Date(inv.expires_at).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-right">
                        {canResend || canRevoke ? (
                          <div className="inline-flex items-center justify-end gap-2">
                            {canResend && (
                              <Button
                                type="button"
                                variant="secondary"
                                size="sm"
                                loading={resendingId === inv.id}
                                onClick={() => onResend(inv)}
                              >
                                Renew
                              </Button>
                            )}
                            {canRevoke && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => onRevoke(inv)}
                              >
                                Revoke
                              </Button>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-[var(--color-text-muted)]">—</span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </CardContent>
    </Card>
  );
}
