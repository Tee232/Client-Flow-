import { Check, KeyRound, LogOut, Pencil, Shield, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChangePasswordModal } from '../components/account/ChangePasswordModal';
import { PageHeader } from '../components/layout';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Modal,
  ThemeSwitcher,
  useToast,
} from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { useWorkspace } from '../hooks/useWorkspace';
import { AuthError } from '../services/authService';

function splitFullName(fullName: string): { firstName: string; lastName: string } {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { firstName: '', lastName: '' };
  if (parts.length === 1) return { firstName: parts[0], lastName: '' };
  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(' '),
  };
}

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CF';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Redesigned Profile & Account Settings page adapted from the Profile Inspiration layout.
 */
export function AccountPage() {
  const { logout, updateProfile } = useAuth();
  const { user, workspace, role } = useWorkspace();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const [signingOut, setSigningOut] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  const initialName = splitFullName(user?.full_name ?? 'Workspace User');
  const defaultTitle =
    user?.job_title ?? (role === 'Owner' ? 'Creative Director' : 'Brand Designer');

  const [firstName, setFirstName] = useState(initialName.firstName);
  const [lastName, setLastName] = useState(initialName.lastName);
  const [phone, setPhone] = useState(user?.phone ?? '+1 (555) 234-5678');
  const [jobTitle, setJobTitle] = useState(defaultTitle);

  useEffect(() => {
    if (!isEditing && user) {
      const parsed = splitFullName(user.full_name);
      setFirstName(parsed.firstName);
      setLastName(parsed.lastName);
      setPhone(user.phone ?? '+1 (555) 234-5678');
      setJobTitle(
        user.job_title ?? (role === 'Owner' ? 'Creative Director' : 'Brand Designer')
      );
      setProfileError(null);
    }
  }, [user, role, isEditing]);

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setSigningOut(false);
    }
  };

  const handleSaveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const combinedName = [firstName.trim(), lastName.trim()].filter(Boolean).join(' ');
    if (!combinedName) {
      setProfileError('First name is required.');
      return;
    }

    setProfileError(null);
    setSavingProfile(true);
    try {
      await updateProfile({
        full_name: combinedName,
        phone: phone.trim(),
        job_title: jobTitle.trim(),
      });
      setIsEditing(false);
      pushToast({
        title: 'Profile updated',
        description: 'Your account details have been saved.',
        variant: 'success',
      });
    } catch (err) {
      setProfileError(err instanceof AuthError ? err.message : 'Unable to save profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setProfileError(null);
  };

  const accessRoleLabel = role === 'Owner' ? 'Workspace Owner' : 'Team Member';
  const displayName = user?.full_name ?? 'Workspace User';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profile"
        description="View and manage your profile details, security, and appearance preferences."
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              type="button"
              leftIcon={<KeyRound className="h-4 w-4" />}
              onClick={() => setChangePasswordOpen(true)}
            >
              Change Password
            </Button>
            <Button
              type="button"
              variant="outline"
              leftIcon={<LogOut className="h-4 w-4" />}
              onClick={() => setLogoutConfirmOpen(true)}
            >
              Log out
            </Button>
          </div>
        }
      />

      <div className="w-full space-y-5">
        <Card>
          <CardContent className="p-6 sm:p-8">
            <div className="flex flex-col items-center text-center">
              <div className="flex h-24 w-24 items-center justify-center rounded-2xl border border-[var(--color-border)] bg-[var(--color-primary-subtle)] text-2xl font-bold tracking-tight text-[var(--color-primary)] shadow-[var(--shadow-sm)]">
                {getInitials(displayName)}
              </div>

              <h2 className="mt-3 text-lg font-semibold text-[var(--color-text-primary)]">
                {displayName}
              </h2>
              <p className="text-[13px] text-[var(--color-text-secondary)]">
                {jobTitle || accessRoleLabel}
              </p>

              <div className="mt-3">
                {!isEditing ? (
                  <button
                    type="button"
                    onClick={() => setIsEditing(true)}
                    className="inline-flex items-center gap-1.5 rounded-[var(--radius-xs)] px-3 py-1.5 text-[13px] font-semibold text-[var(--color-primary)] transition-colors hover:bg-[var(--color-primary-subtle)] cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </button>
                ) : (
                  <Badge tone="primary">Editing profile</Badge>
                )}
              </div>
            </div>

            <form onSubmit={handleSaveProfile} noValidate className="mt-7 space-y-5">
              {profileError && (
                <div
                  role="alert"
                  className="rounded-[var(--radius-control)] border border-[var(--color-error)]/30 bg-[var(--color-error-bg)] px-4 py-2.5 text-[13px] text-[var(--color-error-text)]"
                >
                  {profileError}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  id="profile-first-name"
                  label="First Name"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  disabled={!isEditing}
                  required
                />
                <Input
                  id="profile-last-name"
                  label="Last Name"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  disabled={!isEditing}
                />
                <Input
                  id="profile-email"
                  label="Email Address"
                  type="email"
                  value={user?.email ?? ''}
                  disabled
                  helperText="Work email is managed by your workspace administrator."
                />
                <Input
                  id="profile-phone"
                  label="Phone Number"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  disabled={!isEditing}
                  placeholder="+1 (555) 234-5678"
                />
                <Input
                  id="profile-job-title"
                  label="Professional Title"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  disabled={!isEditing}
                  placeholder="e.g. Creative Director"
                />
                <div className="space-y-1.5">
                  <label
                    htmlFor="profile-access-role"
                    className="block text-[13px] font-semibold text-[var(--color-text-primary)]"
                  >
                    Access Role
                  </label>
                  <div
                    id="profile-access-role"
                    className="flex h-[44px] items-center justify-between rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] px-3.5 text-[14px] text-[var(--color-text-primary)]"
                  >
                    <span>{accessRoleLabel}</span>
                    <Badge
                      tone={role === 'Owner' ? 'primary' : 'accent'}
                      icon={<Shield className="h-3 w-3" />}
                    >
                      {role ?? 'Member'}
                    </Badge>
                  </div>
                </div>
              </div>

              {isEditing && (
                <div className="flex items-center justify-end gap-2.5 border-t border-[var(--color-border)] pt-4">
                  <Button
                    type="button"
                    variant="secondary"
                    leftIcon={<X className="h-4 w-4" />}
                    onClick={handleCancelEdit}
                    disabled={savingProfile}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    loading={savingProfile}
                    leftIcon={<Check className="h-4 w-4" />}
                  >
                    Save changes
                  </Button>
                </div>
              )}
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
            <div className="flex items-center gap-3">
              <span
                className="h-2.5 w-2.5 rounded-full bg-[var(--color-success)]"
                aria-hidden="true"
              />
              <div>
                <p className="text-[14px] font-semibold text-[var(--color-text-primary)]">
                  Status
                </p>
                <p className="text-[12px] text-[var(--color-text-muted)]">
                  Active member of {workspace?.name ?? 'ClientFlow Studio'}
                </p>
              </div>
            </div>
            <Badge tone="success">Active</Badge>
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

      <ChangePasswordModal
        open={changePasswordOpen}
        onClose={() => setChangePasswordOpen(false)}
      />

      <Modal
        open={logoutConfirmOpen}
        onClose={() => !signingOut && setLogoutConfirmOpen(false)}
        title="Log out"
        size="md"
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setLogoutConfirmOpen(false)}
              disabled={signingOut}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              loading={signingOut}
              onClick={() => void handleLogout()}
            >
              Yes, log out
            </Button>
          </div>
        }
      >
        <p className="text-[14px] text-[var(--color-text-secondary)]">
          Are you sure you want to log out?
        </p>
      </Modal>
    </div>
  );
}
