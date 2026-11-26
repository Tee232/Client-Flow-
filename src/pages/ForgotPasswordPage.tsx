import { AlertCircle, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AuthLayout } from '../components/auth/AuthLayout';
import { Button, Input } from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { isSupabaseConfigured } from '../lib/supabase';
import { AuthError } from '../services/authService';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const COMPANY_EMAIL_DOMAIN = 'clientflow.com';

/**
 * Allows pre-created users to request a password recovery email.
 */
export function ForgotPasswordPage() {
  const { requestPasswordReset } = useAuth();

  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | undefined>();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setEmailError('Work email is required.');
      return;
    }
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setEmailError('Enter a valid email address.');
      return;
    }

    const domainParts = trimmedEmail.toLowerCase().split('@');
    if (domainParts.length !== 2 || domainParts[1] !== COMPANY_EMAIL_DOMAIN) {
      setEmailError('Please use your ClientFlow work email (e.g. name@clientflow.com).');
      return;
    }

    setEmailError(undefined);
    setSubmitting(true);
    try {
      await requestPasswordReset(trimmedEmail);
      setSubmitted(true);
    } catch (error) {
      const message =
        error instanceof AuthError
          ? error.message
          : 'Unable to send recovery email. Please try again.';
      setSubmitError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Forgot password"
      subtitle="Enter your work email and we will send a password reset link."
    >
      {submitted ? (
        <div className="space-y-4">
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-[var(--radius-control)] bg-[var(--color-success-bg)] p-3.5 text-[13px] text-[var(--color-success-text)]"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">Recovery instructions sent</p>
              <p className="mt-1">
                If an account exists for <span className="font-semibold">{email.trim()}</span>, a
                password reset link has been sent.
              </p>
            </div>
          </div>

          {!isSupabaseConfigured() && (
            <Link
              to="/reset-password"
              className="inline-flex min-h-[44px] items-center text-[13px] font-semibold text-[var(--color-primary)] hover:underline"
            >
              Continue to Reset Password (local preview)
            </Link>
          )}

          <div>
            <Link
              to="/login"
              className="inline-flex min-h-[44px] items-center gap-1.5 text-[13px] font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to sign in</span>
            </Link>
          </div>
        </div>
      ) : (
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
            placeholder="name@clientflow.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (emailError) setEmailError(undefined);
            }}
            error={emailError}
            required
          />

          <Button type="submit" size="lg" loading={submitting} className="w-full">
            {submitting ? 'Sending reset link...' : 'Send reset link'}
          </Button>

          <div className="pt-1 text-center">
            <Link
              to="/login"
              className="inline-flex min-h-[44px] items-center gap-1.5 text-[13px] font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to sign in</span>
            </Link>
          </div>
        </form>
      )}
    </AuthLayout>
  );
}
