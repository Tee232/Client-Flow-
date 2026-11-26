import { AlertCircle, RefreshCw, UserPlus, Users } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { PageHeader } from '../components/layout';
import { InvitationsCard, TeamMembersTable } from '../components/team';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  LoadingState,
  Modal,
  useToast,
} from '../components/ui';
import { usePermissions } from '../hooks/usePermissions';
import { useWorkspace } from '../hooks/useWorkspace';
import {
  InvitationError,
  listWorkspaceInvitations,
  revokeInvitation,
} from '../services/invitationService';
import {
  TeamError,
  listWorkspaceMembers,
  removeWorkspaceMember,
} from '../services/teamService';
import type { Invitation, WorkspaceMember } from '../types';

/**
 * Displays workspace members and their roles, with Owner-only Invite Member
 * navigation, invitation management, and Team Member removal controls.
 */
export function TeamPage() {
  const { workspace, user, role, isLoading: workspaceLoading } = useWorkspace();
  const { canInviteMembers, canViewInvitations, canRemoveMembers } = usePermissions();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [memberToRemove, setMemberToRemove] = useState<WorkspaceMember | null>(null);
  const [removing, setRemoving] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  const locationState = location.state as {
    accessDenied?: boolean;
    attemptedPath?: string;
  } | null;

  const loadTeamData = useCallback(async () => {
    if (workspaceLoading) return;
    if (!workspace?.id || !role) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const [memberRows, invitationRows] = await Promise.all([
        listWorkspaceMembers(workspace.id),
        canViewInvitations
          ? listWorkspaceInvitations(workspace.id, role)
          : Promise.resolve([]),
      ]);
      setMembers(memberRows);
      setInvitations(invitationRows);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load workspace team data.'
      );
    } finally {
      setLoading(false);
    }
  }, [workspace?.id, role, canViewInvitations, workspaceLoading]);

  useEffect(() => {
    void loadTeamData();
  }, [loadTeamData]);

  const handleConfirmRemove = async () => {
    if (!workspace?.id || !user?.id || !role || !memberToRemove) return;

    setRemoving(true);
    try {
      await removeWorkspaceMember({
        workspaceId: workspace.id,
        memberId: memberToRemove.id,
        actorUserId: user.id,
        actorRole: role,
      });
      setMembers((prev) => prev.filter((item) => item.id !== memberToRemove.id));
      pushToast({
        title: 'Member removed',
        description: `${memberToRemove.profile?.full_name ?? 'Team member'} was removed from ${workspace.name}.`,
        variant: 'info',
      });
      setMemberToRemove(null);
    } catch (err) {
      pushToast({
        title: 'Unable to remove member',
        description: err instanceof TeamError ? err.message : 'Please try again.',
        variant: 'error',
      });
    } finally {
      setRemoving(false);
    }
  };

  const handleRevokeInvitation = async (invitation: Invitation) => {
    if (!workspace?.id || !role) return;
    setRevokingId(invitation.id);
    try {
      const updated = await revokeInvitation({
        workspaceId: workspace.id,
        invitationId: invitation.id,
        actorRole: role,
      });
      setInvitations((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      pushToast({
        title: 'Invitation revoked',
        description: `Invitation for ${invitation.email} has been revoked.`,
        variant: 'info',
      });
    } catch (err) {
      pushToast({
        title: 'Unable to revoke invitation',
        description:
          err instanceof InvitationError ? err.message : 'Please try again.',
        variant: 'error',
      });
    } finally {
      setRevokingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Team"
        description={`Workspace members and roles for ${workspace?.name ?? 'your workspace'}.`}
        actions={
          canInviteMembers ? (
            <Button
              leftIcon={<UserPlus className="h-4 w-4" />}
              onClick={() => navigate('/team/invitations/new')}
            >
              Invite member
            </Button>
          ) : undefined
        }
      />

      {locationState?.accessDenied && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[var(--radius-control)] border border-[var(--color-error)]/30 bg-[var(--color-error-bg)] p-3.5 text-[13px] text-[var(--color-error-text)]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Access denied: only Workspace Owners can access{' '}
            <code>{locationState.attemptedPath ?? '/team/invitations/new'}</code>.
          </span>
        </div>
      )}

      {loading || workspaceLoading ? (
        <LoadingState label="Loading team members..." />
      ) : error ? (
        <div
          role="alert"
          className="flex flex-col items-start justify-between gap-4 rounded-[var(--radius-card)] border border-[var(--color-error)]/30 bg-[var(--color-error-bg)] p-5 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3 text-[14px] text-[var(--color-error-text)]">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">Unable to load team members</p>
              <p className="mt-0.5">{error}</p>
            </div>
          </div>
          <Button
            variant="outline"
            leftIcon={<RefreshCw className="h-4 w-4" />}
            onClick={() => void loadTeamData()}
          >
            Retry
          </Button>
        </div>
      ) : (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Workspace members ({members.length})</CardTitle>
                <CardDescription>
                  {canInviteMembers
                    ? 'Manage workspace team membership. Workspace roles are fixed in V1.'
                    : 'Read-only directory of members in your workspace.'}
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              {members.length === 0 ? (
                <EmptyState
                  icon={<Users className="h-5 w-5" />}
                  title="No team members found"
                  description="Active workspace members will appear here."
                />
              ) : (
                <TeamMembersTable
                  members={members}
                  currentUserId={user?.id}
                  canRemoveMembers={canRemoveMembers}
                  onRequestRemove={setMemberToRemove}
                />
              )}
            </CardContent>
          </Card>

          {canViewInvitations && (
            <InvitationsCard
              invitations={invitations}
              revokingId={revokingId}
              onRevoke={(inv) => void handleRevokeInvitation(inv)}
            />
          )}
        </div>
      )}

      <Modal
        open={Boolean(memberToRemove)}
        onClose={() => setMemberToRemove(null)}
        title="Remove team member"
        description={`Remove ${memberToRemove?.profile?.full_name ?? 'this member'} from ${workspace?.name ?? 'the workspace'}?`}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setMemberToRemove(null)}
              disabled={removing}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              loading={removing}
              onClick={() => void handleConfirmRemove()}
            >
              Remove member
            </Button>
          </>
        }
      >
        <p className="text-[14px] text-[var(--color-text-secondary)]">
          They will immediately lose access to workspace projects and resources.
        </p>
      </Modal>
    </div>
  );
}
