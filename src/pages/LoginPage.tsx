import { AlertCircle } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../components/auth/AuthLayout';
import { Button, Card, Input, PasswordInput } from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { isSupabaseConfigured } from '../lib/supabase';
import { AuthError } from '../services/authService';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Login page authenticating pre-created Workspace Owner and Team Member accounts.
 */
export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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
      nextErrors.email = 'Email address is required.';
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
      await login(email, password);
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

  const showPreviewHelper = !isSupabaseConfigured();

  return (
    <AuthLayout
      title="Sign in to ClientFlow"
      subtitle="Enter your workspace account credentials to continue."
      footer={
        showPreviewHelper ? (
          <Card className="p-4 text-[12px] text-[var(--color-text-secondary)]">
            <p className="font-semibold text-[var(--color-text-primary)]">
              Local preview mode (Supabase not configured)
            </p>
            <p className="mt-1">
              Pre-created accounts (password: <code>Password123!</code>):
            </p>
            <ul className="mt-1.5 space-y-1">
              <li>
                Owner: <code>owner@clientflow.studio</code>
              </li>
              <li>
                Member: <code>member@clientflow.studio</code>
              </li>
            </ul>
          </Card>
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
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="you@agency.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={fieldErrors.email}
          required
        />

        <PasswordInput
          label="Password"
          autoComplete="current-password"
          placeholder="Enter your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={fieldErrors.password}
          required
        />

        <div className="flex items-center justify-end">
          <Link
            to="/forgot-password"
            className="text-[13px] font-semibold text-[var(--color-primary)] hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <Button type="submit" size="lg" loading={submitting} className="w-full">
          Log in
        </Button>
      </form>
    </AuthLayout>
  );
}
