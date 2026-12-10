import { ShieldAlert } from 'lucide-react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import type { WorkspaceRole } from '../../types';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, LoadingState } from '../ui';

export interface ProtectedRouteProps {
  requiredRole?: WorkspaceRole;
  redirectToOnDenied?: string;
}

/**
 * Guards workspace routes against unauthenticated access, missing workspace membership,
 * and insufficient role permissions.
 */
export function ProtectedRoute({
  requiredRole,
  redirectToOnDenied = '/dashboard',
}: ProtectedRouteProps) {
  const { status, role, logout } = useAuth();
  const location = useLocation();

  if (status === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--color-bg)] p-6">
        <LoadingState label="Verifying workspace session..." />
      </div>
    );
  }

  if (status === 'unauthenticated') {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (status === 'no_workspace') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--color-bg)] p-6">
        <Card className="w-full max-w-md">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--color-error-bg)] text-[var(--color-error-text)]">
                <ShieldAlert className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <CardTitle>Workspace access required</CardTitle>
                <CardDescription>
                  Your account does not belong to an active workspace.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-[14px] text-[var(--color-text-secondary)]">
              Ask your Workspace Owner for an invitation or sign out to switch accounts.
            </p>
            <div className="mt-5 flex justify-end">
              <Button variant="outline" onClick={() => void logout()}>
                Log out
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (requiredRole && role !== requiredRole) {
    return (
      <Navigate
        to={redirectToOnDenied}
        state={{ accessDenied: true, attemptedPath: location.pathname }}
        replace
      />
    );
  }

  return <Outlet />;
}
