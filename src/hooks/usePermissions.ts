import { useAuth } from './useAuth';

/**
 * Derives frontend permission flags from the verified workspace membership role.
 * Frontend checks control UI presentation only; backend and RLS enforce security.
 */
export function usePermissions() {
  const { role } = useAuth();
  const isOwner = role === 'Owner';
  const isMember = role === 'Member';

  return {
    role,
    isOwner,
    isMember,
    canCreateProjects: isOwner,
    canDeleteProjects: isOwner,
    canEditAllProjects: isOwner,
    canInviteMembers: isOwner,
    canViewInvitations: isOwner,
    canRevokeInvitations: isOwner,
    canRemoveMembers: isOwner,
  };
}
