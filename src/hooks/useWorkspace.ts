import { useAuth } from './useAuth';

/**
 * Provides the authenticated user's active workspace and role context.
 */
export function useWorkspace() {
  const { workspace, role, user, status } = useAuth();
  return {
    workspace,
    role,
    user,
    isLoading: status === 'loading',
  };
}
