import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Button,
  Card,
  CardContent,
  Drawer,
  Input,
  LoadingState,
  Select,
  useToast,
} from '../components/ui';
import {
  EditMemberDrawer,
  InvitationsCard,
  InviteMemberDrawer,
  MemberDetailsDrawer,
  TeamMembersTable,
  TeamSummaryCards,
} from '../components/team';
import { useWorkspace } from '../hooks/useWorkspace';
import {
  InvitationError,
  listWorkspaceInvitations,
  resendInvitation,
  revokeInvitation,
} from '../services/invitationService';
import {
  listWorkspaceMembers,
  removeWorkspaceMember,
  setWorkspaceMemberStatus,
  TeamError,
} from '../services/teamService';
import type { Invitation, MemberStatus, WorkspaceMember, WorkspaceRole } from '../types';
import { Search, UserPlus } from 'lucide-react';

export function TeamPage() {
  const { user, workspace, role } = useWorkspace();
  const { pushToast } = useToast();
  const location = useLocation();
  const locationState = location.state as { accessDenied?: boolean; attemptedPath?: string } | null;

  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Search & filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'All' | WorkspaceRole>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | MemberStatus>('All');

  // Drawer & confirmation states
  const [inviteOpen, setInviteOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState<WorkspaceMember | null>(null);
  const [editingMember, setEditingMember] = useState<WorkspaceMember | null>(null);
  const [statusTarget, setStatusTarget] = useState<WorkspaceMember | null>(null);
  const [removeTarget, setRemoveTarget] = useState<WorkspaceMember | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<Invitation | null>(null);

  const [actionBusy, setActionBusy] = useState(false);
  const [resendingId, setResendingId] = useState<string | null>(null);

  const isOwner = role === 'Owner';

  const loadTeamData = useCallback(async () => {
    if (!workspace || !user || !role) return;
    setLoading(true);
    setError(null);
    try {
      const [memberList, invitationList] = await Promise.all([
        listWorkspaceMembers(workspace.id),
        isOwner ? listWorkspaceInvitations(workspace.id, role) : Promise.resolve([]),
      ]);
      setMembers(memberList);
      setInvitations(invitationList);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load workspace team.');
    } finally {
      setLoading(false);
    }
  }, [workspace, user, role, isOwner]);

  useEffect(() => {
    void loadTeamData();
  }, [loadTeamData]);

  const filteredMembers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return members.filter((member) => {
      const name = (member.profile?.full_name ?? '').toLowerCase();
      const email = (member.profile?.email ?? '').toLowerCase();
      const matchesQuery = !query || name.includes(query) || email.includes(query);
      const matchesRole = roleFilter === 'All' || member.role === roleFilter;
      const memberStatus = member.status ?? 'Active';
      const matchesStatus = statusFilter === 'All' || memberStatus === statusFilter;
      return matchesQuery && matchesRole && matchesStatus;
    });
  }, [members, searchQuery, roleFilter, statusFilter]);

  const resetFilters = () => {
    setSearchQuery('');
    setRoleFilter('All');
    setStatusFilter('All');
  };

  const handleInvited = (invitation: Invitation) => {
    setInvitations((prev) => [invitation, ...prev.filter((item) => item.id !== invitation.id)]);
    pushToast({
      title: 'Invitation sent',
      description: `An invitation was sent to ${invitation.email}.`,
      variant: 'success',
    });
  };

  const handleMemberUpdated = (updated: WorkspaceMember) => {
    setMembers((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
    setSelectedMember((prev) => (prev?.id === updated.id ? updated : prev));
    pushToast({
      title: 'Member updated',
      description: `${updated.profile?.full_name ?? 'Member'}'s details have been saved.`,
      variant: 'success',
    });
  };

  const confirmToggleStatus = async () => {
    if (!statusTarget || !workspace || !user || !role) return;
    const currentStatus = statusTarget.status ?? 'Active';
    const nextStatus: MemberStatus = currentStatus === 'Active' ? 'Deactivated' : 'Active';

    setActionBusy(true);
    try {
      const updated = await setWorkspaceMemberStatus({
        workspaceId: workspace.id,
        memberId: statusTarget.id,
        actorRole: role,
        actorUserId: user.id,
        status: nextStatus,
      });
      const updatedName = updated.profile?.full_name ?? 'Member';
      setMembers((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
      setSelectedMember((prev) => (prev?.id === updated.id ? updated : prev));
      pushToast({
        title: nextStatus === 'Deactivated' ? 'Member deactivated' : 'Member reactivated',
        description:
          nextStatus === 'Deactivated'
            ? `${updatedName} has been deactivated.`
            : `${updatedName} is active again.`,
        variant: 'info',
      });
      setStatusTarget(null);
    } catch (err) {
      pushToast({
        title: 'Status update failed',
        description: err instanceof TeamError ? err.message : 'Could not update member status.',
        variant: 'error',
      });
    } finally {
      setActionBusy(false);
    }
  };

  const confirmRemoveMember = async () => {
    if (!removeTarget || !workspace || !user || !role) return;
    const targetName = removeTarget.profile?.full_name ?? 'Member';
    setActionBusy(true);
    try {
      await removeWorkspaceMember({
        workspaceId: workspace.id,
        memberId: removeTarget.id,
        actorRole: role,
        actorUserId: user.id,
      });
      setMembers((prev) => prev.filter((m) => m.id !== removeTarget.id));
      if (selectedMember?.id === removeTarget.id) {
        setSelectedMember(null);
      }
      pushToast({
        title: 'Member removed',
        description: `${targetName} was removed from ${workspace.name}.`,
        variant: 'info',
      });
      setRemoveTarget(null);
    } catch (err) {
      pushToast({
        title: 'Could not remove member',
        description: err instanceof TeamError ? err.message : 'Unable to remove member.',
        variant: 'error',
      });
    } finally {
      setActionBusy(false);
    }
  };

  const handleResendInvitation = async (invitation: Invitation) => {
    if (!workspace || !user || !role) return;
    setResendingId(invitation.id);
    try {
      const result = await resendInvitation({
        workspaceId: workspace.id,
        invitationId: invitation.id,
        actorRole: role,
      });
      setInvitations((prev) =>
        prev.map((item) => (item.id === invitation.id ? result.invitation : item)),
      );
      pushToast({
        title: 'Invitation resent',
        description: `A fresh 7-day invitation was sent to ${invitation.email}.`,
        variant: 'success',
      });
    } catch (err) {
      pushToast({
        title: 'Could not resend invitation',
        description:
          err instanceof InvitationError ? err.message : 'Unable to resend invitation.',
        variant: 'error',
      });
    } finally {
      setResendingId(null);
    }
  };

  const confirmRevokeInvitation = async () => {
    if (!revokeTarget || !workspace || !user || !role) return;
    setActionBusy(true);
    try {
      const updated = await revokeInvitation({
        workspaceId: workspace.id,
        invitationId: revokeTarget.id,
        actorRole: role,
      });
      setInvitations((prev) => prev.map((inv) => (inv.id === updated.id ? updated : inv)));
      pushToast({
        title: 'Invitation revoked',
        description: `The invitation to ${revokeTarget.email} has been revoked.`,
        variant: 'info',
      });
      setRevokeTarget(null);
    } catch (err) {
      pushToast({
        title: 'Could not revoke invitation',
        description:
          err instanceof InvitationError ? err.message : 'Unable to revoke invitation.',
        variant: 'error',
      });
    } finally {
      setActionBusy(false);
    }
  };

  if (loading) {
    return <LoadingState label="Loading workspace team..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)]">Team</h1>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            {isOwner
              ? `Manage workspace members, roles, and invitations for ${workspace?.name ?? 'your workspace'}.`
              : `View your teammates in ${workspace?.name ?? 'this workspace'}.`}
          </p>
        </div>

        {isOwner && (
          <Button type="button" onClick={() => setInviteOpen(true)}>
            <UserPlus className="h-4 w-4" />
            Invite member
          </Button>
        )}
      </div>

      {locationState?.accessDenied && (
        <div
          role="alert"
          className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300"
        >
          Access denied: Workspace Owner permissions are required to access{' '}
          {locationState.attemptedPath ?? 'that page'}.
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
        >
          {error}
        </div>
      )}

      <TeamSummaryCards members={members} invitations={invitations} isOwner={isOwner} />

      <Card>
        <CardContent className="p-4">
          <div className="grid gap-3 md:grid-cols-[1fr_180px_180px] md:items-end">
            <div className="relative">
              <Input
                label="Search members"
                placeholder="Search by name or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
              <Search
                className="pointer-events-none absolute bottom-3.5 left-3 h-4 w-4 text-[var(--color-text-muted)]"
                aria-hidden="true"
              />
            </div>

            <Select
              label="Role"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as 'All' | WorkspaceRole)}
              options={[
                { label: 'All roles', value: 'All' },
                { label: 'Owner', value: 'Owner' },
                { label: 'Member', value: 'Member' },
              ]}
            />

            <Select
              label="Status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'All' | MemberStatus)}
              options={[
                { label: 'All statuses', value: 'All' },
                { label: 'Active', value: 'Active' },
                { label: 'Deactivated', value: 'Deactivated' },
              ]}
            />
          </div>
        </CardContent>
      </Card>

      <TeamMembersTable
        members={filteredMembers}
        totalCount={members.length}
        currentUserId={user?.id ?? ''}
        isOwner={isOwner}
        onViewMember={(member) => setSelectedMember(member)}
        onEditMember={(member) => setEditingMember(member)}
        onToggleStatus={(member) => setStatusTarget(member)}
        onRemoveMember={(member) => setRemoveTarget(member)}
        onResetFilters={resetFilters}
      />

      {isOwner && (
        <InvitationsCard
          invitations={invitations}
          onRevoke={(invitation) => setRevokeTarget(invitation)}
          onResend={handleResendInvitation}
          resendingId={resendingId}
        />
      )}

      {workspace && user && role && isOwner && (
        <InviteMemberDrawer
          open={inviteOpen}
          onClose={() => setInviteOpen(false)}
          workspaceId={workspace.id}
          actorRole={role}
          actorUserId={user.id}
          onInvited={handleInvited}
        />
      )}

      <MemberDetailsDrawer
        member={selectedMember}
        open={Boolean(selectedMember)}
        onClose={() => setSelectedMember(null)}
        isOwner={isOwner}
        isSelf={selectedMember?.user_id === user?.id}
        onEdit={(member) => {
          setSelectedMember(null);
          setEditingMember(member);
        }}
        onToggleStatus={(member) => {
          setSelectedMember(null);
          setStatusTarget(member);
        }}
        onRemove={(member) => {
          setSelectedMember(null);
          setRemoveTarget(member);
        }}
      />

      {workspace && user && role && isOwner && (
        <EditMemberDrawer
          member={editingMember}
          open={Boolean(editingMember)}
          onClose={() => setEditingMember(null)}
          workspaceId={workspace.id}
          actorUserId={user.id}
          actorRole={role}
          isSelf={editingMember?.user_id === user.id}
          onUpdated={handleMemberUpdated}
        />
      )}

      <Drawer
        open={Boolean(statusTarget)}
        onClose={() => !actionBusy && setStatusTarget(null)}
        title={
          (statusTarget?.status ?? 'Active') === 'Active'
            ? 'Deactivate team member'
            : 'Reactivate team member'
        }
        description={
          statusTarget
            ? (statusTarget.status ?? 'Active') === 'Active'
              ? `Deactivating ${statusTarget.profile?.full_name ?? 'this member'} suspends their workspace access until reactivated.`
              : `Reactivating ${statusTarget.profile?.full_name ?? 'this member'} restores their active workspace access.`
            : undefined
        }
        size="md"
        footer={
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setStatusTarget(null)}
              disabled={actionBusy}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant={(statusTarget?.status ?? 'Active') === 'Active' ? 'destructive' : 'primary'}
              loading={actionBusy}
              onClick={confirmToggleStatus}
            >
              {(statusTarget?.status ?? 'Active') === 'Active' ? 'Deactivate' : 'Reactivate'}
            </Button>
          </div>
        }
      >
        <p className="text-sm text-[var(--color-text-secondary)]">
          {(statusTarget?.status ?? 'Active') === 'Active'
            ? 'Deactivated members remain listed in the team directory for historical project attribution and can be reactivated at any time.'
            : 'This member will immediately regain active status in the workspace directory.'}
        </p>
      </Drawer>

      <Drawer
        open={Boolean(removeTarget)}
        onClose={() => !actionBusy && setRemoveTarget(null)}
        title="Remove team member"
        description={
          removeTarget
            ? `Remove ${removeTarget.profile?.full_name ?? 'this member'} (${removeTarget.profile?.email ?? ''}) from ${workspace?.name ?? 'this workspace'}?`
            : undefined
        }
        size="md"
        footer={
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setRemoveTarget(null)}
              disabled={actionBusy}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              loading={actionBusy}
              onClick={confirmRemoveMember}
            >
              Remove member
            </Button>
          </div>
        }
      >
        <p className="text-sm text-[var(--color-text-secondary)]">
          This permanently removes the member from the workspace directory. You can re-invite them
          later if they need access again.
        </p>
      </Drawer>

      <Drawer
        open={Boolean(revokeTarget)}
        onClose={() => !actionBusy && setRevokeTarget(null)}
        title="Revoke invitation"
        description={
          revokeTarget
            ? `Revoke the pending invitation sent to ${revokeTarget.email}?`
            : undefined
        }
        size="md"
        footer={
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setRevokeTarget(null)}
              disabled={actionBusy}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              loading={actionBusy}
              onClick={confirmRevokeInvitation}
            >
              Revoke invitation
            </Button>
          </div>
        }
      >
        <p className="text-sm text-[var(--color-text-secondary)]">
          Once revoked, the invitation acceptance link can no longer be used. You can send a new
          invitation at any time.
        </p>
      </Drawer>
    </div>
  );
}
