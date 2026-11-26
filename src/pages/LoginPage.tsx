import { AlertCircle } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../components/auth/AuthLayout';
import { Button, Checkbox, Input, PasswordInput, useToast } from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { isSupabaseConfigured } from '../lib/supabase';
import { AuthError, getRememberedEmail } from '../services/authService';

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
  const [email, setEmail] = useState(initialRememberedEmail);
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(Boolean(initialRememberedEmail));
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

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
      await login(email, password, rememberMe);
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
          : 'Unable to sign in. Please check your credentials and try again.';
      setSubmitError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoAccount = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('Password123!');
    setFieldErrors({});
    setSubmitError(null);
  };

  const showPreviewHelper = !isSupabaseConfigured();

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to your ClientFlow workspace"
      footer={
        showPreviewHelper ? (
          <div className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] p-4 text-[12px] text-[var(--color-text-secondary)]">
            <div className="flex items-center justify-between gap-2">
              <p className="font-semibold text-[var(--color-text-primary)]">
                Pre-created workspace accounts
              </p>
              <span className="text-[11px] text-[var(--color-text-secondary)]">
                Password: <code>Password123!</code>
              </span>
            </div>

            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => fillDemoAccount('owner@clientflow.studio')}
                className="flex min-h-[40px] flex-col items-start justify-center rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-left transition-colors hover:border-[var(--color-primary)] cursor-pointer"
              >
                <span className="font-semibold text-[var(--color-text-primary)]">
                  Workspace Owner
                </span>
                <span className="truncate text-[11px] text-[var(--color-text-secondary)]">
                  owner@clientflow.studio
                </span>
              </button>

              <button
                type="button"
                onClick={() => fillDemoAccount('member@clientflow.studio')}
                className="flex min-h-[40px] flex-col items-start justify-center rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-left transition-colors hover:border-[var(--color-primary)] cursor-pointer"
              >
                <span className="font-semibold text-[var(--color-text-primary)]">
                  Team Member
                </span>
                <span className="truncate text-[11px] text-[var(--color-text-secondary)]">
                  member@clientflow.studio
                </span>
              </button>
            </div>
          </div>
        ) : undefined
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
