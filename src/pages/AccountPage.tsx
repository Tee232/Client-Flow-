import { LogOut, Shield, User } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../components/layout';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ThemeSwitcher,
} from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { useWorkspace } from '../hooks/useWorkspace';

/**
 * Displays the authenticated user's profile, workspace role, theme setting, and logout action.
 */
export function AccountPage() {
  const { logout } = useAuth();
  const { user, workspace, role } = useWorkspace();
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Account"
        description="Manage your profile information, workspace role, and appearance preferences."
        actions={
          <Button
            variant="outline"
            loading={signingOut}
            leftIcon={<LogOut className="h-4 w-4" />}
            onClick={() => void handleLogout()}
          >
            Log out
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Profile &amp; Workspace</CardTitle>
              <CardDescription>
                Your authenticated identity and active workspace membership.
              </CardDescription>
            </div>
            <Badge
              tone={role === 'Owner' ? 'primary' : 'accent'}
              icon={<Shield className="h-3.5 w-3.5" />}
            >
              {role === 'Owner' ? 'Workspace Owner' : 'Team Member'}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3 rounded-[var(--radius-control)] bg-[var(--color-surface-secondary)] p-3.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--color-primary-subtle)] text-[var(--color-primary)]">
                <User className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="truncate font-semibold text-[var(--color-text-primary)]">
                  {user?.full_name ?? 'Workspace User'}
                </p>
                <p className="truncate text-[13px] text-[var(--color-text-secondary)]">
                  {user?.email ?? ''}
                </p>
              </div>
            </div>

            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-[var(--radius-control)] border border-[var(--color-border)] p-3">
                <dt className="text-[12px] text-[var(--color-text-muted)]">Workspace</dt>
                <dd className="mt-1 font-semibold text-[var(--color-text-primary)]">
                  {workspace?.name ?? 'Unknown'}
                </dd>
              </div>
              <div className="rounded-[var(--radius-control)] border border-[var(--color-border)] p-3">
                <dt className="text-[12px] text-[var(--color-text-muted)]">Assigned role</dt>
                <dd className="mt-1 font-semibold text-[var(--color-text-primary)]">
                  {role === 'Owner' ? 'Workspace Owner' : 'Team Member'}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Appearance</CardTitle>
              <CardDescription>
                Choose Light, Dark, or follow your System theme preference.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <ThemeSwitcher />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
