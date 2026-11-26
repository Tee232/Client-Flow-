import { Ban, Mail } from 'lucide-react';
import type { Invitation } from '../../types';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  StatusBadge,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from '../ui';

function formatDate(isoString: string): string {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return isoString;
  return parsed.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export interface InvitationsCardProps {
  invitations: Invitation[];
  revokingId: string | null;
  onRevoke: (invitation: Invitation) => void;
}

/**
 * Owner-only workspace invitations table displaying Pending, Accepted, Expired, and Revoked states.
 */
export function InvitationsCard({
  invitations,
  revokingId,
  onRevoke,
}: InvitationsCardProps) {
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Invitations ({invitations.length})</CardTitle>
          <CardDescription>
            Visible to Workspace Owners only. V1 invitations grant the Team Member role.
          </CardDescription>
        </div>
      </CardHeader>

      <CardContent>
        {invitations.length === 0 ? (
          <EmptyState
            icon={<Mail className="h-5 w-5" />}
            title="No invitations sent yet"
            description="Invite Team Members from the Invite member page to track pending, accepted, expired, or revoked invitations."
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
                {invitations.map((invitation) => (
                  <TableRow key={invitation.id}>
                    <TableCell className="font-semibold">{invitation.email}</TableCell>
                    <TableCell>
                      <Badge tone="neutral">Team Member</Badge>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={invitation.status} />
                    </TableCell>
                    <TableCell className="text-[13px] text-[var(--color-text-secondary)]">
                      {formatDate(invitation.expires_at)}
                    </TableCell>
                    <TableCell className="text-right">
                      {invitation.status === 'Pending' ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          loading={revokingId === invitation.id}
                          leftIcon={<Ban className="h-4 w-4" />}
                          onClick={() => onRevoke(invitation)}
                          aria-label={`Revoke invitation for ${invitation.email}`}
                          className="text-[var(--color-error-text)] hover:bg-[var(--color-error-bg)]"
                        >
                          Revoke
                        </Button>
                      ) : (
                        <span className="text-[12px] text-[var(--color-text-muted)]">—</span>
                      )}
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
