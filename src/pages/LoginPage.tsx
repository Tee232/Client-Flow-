import { AlertCircle, Check } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../components/auth/AuthLayout';
import { Button, Checkbox, Input, PasswordInput, useToast } from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { AuthError, getRememberedEmail } from '../services/authService';
import type { WorkspaceRole } from '../types';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Login page authenticating pre-created Workspace Owner and Team Member accounts.
 */
export function LoginPage() {
  const { login } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const initialRememberedEmail = getRememberedEmail();
  const [email, setEmail] = useState(initialRememberedEmail ?? '');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(Boolean(initialRememberedEmail));
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [selectedRole, setSelectedRole] = useState<WorkspaceRole | null>(null);

  const fromLocation = (location.state as { from?: { pathname?: string } } | null)?.from;
  const candidatePath = fromLocation?.pathname;
  const isSafeInternalRedirect =
    typeof candidatePath === 'string' &&
    candidatePath.startsWith('/') &&
    !candidatePath.startsWith('//') &&
    candidatePath !== '/login' &&
    candidatePath !== '/forgot-password' &&
    candidatePath !== '/reset-password';
  const redirectTarget = isSafeInternalRedirect ? candidatePath : '/dashboard';

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    if (!selectedRole) {
      setSubmitError('Please choose how you are logging in.');
      return;
    }

    const nextErrors: { email?: string; password?: string } = {};
    if (!email.trim()) {
      nextErrors.email = 'Work email is required.';
    } else if (!EMAIL_PATTERN.test(email.trim())) {
      nextErrors.email = 'Enter a valid email address.';
    }

    if (!password) {
      nextErrors.password = 'Password is required.';
    }

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      await login(email, password, selectedRole, rememberMe);
      pushToast({
        title: 'Welcome back',
        description: 'Signed in to your ClientFlow workspace.',
        variant: 'success',
      });
      navigate(redirectTarget, { replace: true });
    } catch (error) {
      const message =
        error instanceof AuthError
          ? error.message
          : 'Unable to sign in. Please try again.';
      setSubmitError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const selectRole = (role: WorkspaceRole) => {
    setSelectedRole(role);
    setFieldErrors({});
    setSubmitError(null);
  };

  const roleOptions: { role: WorkspaceRole; title: string; description: string }[] = [
    {
      role: 'Owner',
      title: 'Creative Owner',
      description: 'Lead your workspace and review project work.',
    },
    {
      role: 'Member',
      title: 'Team Member',
      description: 'Track assigned work and share progress.',
    },
  ];

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to your ClientFlow workspace"
      footer={
        <div>
          <h2 className="mb-2.5 text-[13px] font-semibold text-[var(--color-text-primary)]">
            Are you logging in as?
          </h2>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {roleOptions.map(({ role, title, description }) => {
              const isSelected = selectedRole === role;
              return (
                <button
                  key={role}
                  type="button"
                  disabled={submitting}
                  aria-pressed={isSelected}
                  onClick={() => selectRole(role)}
                  className={`relative flex min-h-[72px] items-start gap-2.5 rounded-[var(--radius-control)] border p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-70 ${
                    isSelected
                      ? 'border-[var(--color-primary)] bg-[var(--color-primary-subtle)]'
                      : 'border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-border-strong)]'
                  }`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-semibold text-[var(--color-text-primary)]">
                      {title}
                    </span>
                    <span className="mt-0.5 block text-[11px] leading-4 text-[var(--color-text-secondary)]">
                      {description}
                    </span>
                  </span>
                  <span
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                      isSelected
                        ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-white'
                        : 'border-[var(--color-border-strong)] text-transparent'
                    }`}
                    aria-hidden="true"
                  >
                    {isSelected && <Check className="h-3 w-3" strokeWidth={3} />}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-[10px] leading-4 text-[var(--color-text-muted)]">
            Demo accounts: creativeowner@clientflow.com · teammember@clientflow.com
          </p>
        </div>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {submitError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-[var(--radius-control)] border border-[var(--color-error)]/30 bg-[var(--color-error-bg)] p-3 text-[13px] text-[var(--color-error-text)]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{submitError}</span>
          </div>
        )}

        <Input
          label="Work email"
          type="email"
          autoComplete="email"
          placeholder="you@agency.com"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (fieldErrors.email) {
              setFieldErrors((prev) => ({ ...prev, email: undefined }));
            }
          }}
          error={fieldErrors.email}
          required
        />

        <PasswordInput
          label="Password"
          autoComplete="current-password"
          placeholder="Enter your password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            if (fieldErrors.password) {
              setFieldErrors((prev) => ({ ...prev, password: undefined }));
            }
          }}
          error={fieldErrors.password}
          required
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <Checkbox
            label="Remember me"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
          />

          <Link
            to="/forgot-password"
            className="inline-flex min-h-[44px] items-center text-[13px] font-semibold text-[var(--color-primary)] hover:text-[var(--color-primary-hover)] hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <Button type="submit" size="lg" loading={submitting} className="w-full">
          {submitting ? 'Signing in...' : 'Sign in'}
        </Button>
      </form>
    </AuthLayout>
  );
}
