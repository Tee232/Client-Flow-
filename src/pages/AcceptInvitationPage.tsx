import { AlertCircle, CheckCircle2, Shield } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AuthLayout } from '../components/auth/AuthLayout';
import { Badge, Button, Input, LoadingState, PasswordInput } from '../components/ui';
import {
  InvitationError,
  acceptInvitation,
  validateInvitationToken,
  type InvitationPreviewDetails,
} from '../services/invitationService';

/**
 * Token-gated invitation acceptance page (/invitations/accept).
 */
export function AcceptInvitationPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';

  const [details, setDetails] = useState<InvitationPreviewDetails | null>(null);
  const [validating, setValidating] = useState(true);
  const [tokenError, setTokenError] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{
    fullName?: string;
    password?: string;
  }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [acceptedInfo, setAcceptedInfo] = useState<{
    workspaceName: string;
    email: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    setValidating(true);
    setTokenError(null);

    validateInvitationToken(token)
      .then((data) => {
        if (active) {
          setDetails(data);
        }
      })
      .catch((error) => {
        if (active) {
          setTokenError(
            error instanceof InvitationError
              ? error.message
              : 'This invitation link is invalid or expired.'
          );
        }
      })
      .finally(() => {
        if (active) {
          setValidating(false);
        }
      });

    return () => {
      active = false;
    };
  }, [token]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    const nextErrors: { fullName?: string; password?: string } = {};
    if (!fullName.trim()) {
      nextErrors.fullName = 'Full name is required.';
    }
    if (!password || password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters.';
    }

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      const result = await acceptInvitation({
        token,
        fullName,
        password,
      });
      setAcceptedInfo(result);
    } catch (error) {
      setSubmitError(
        error instanceof InvitationError
          ? error.message
          : 'Unable to accept invitation.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Workspace invitation"
      subtitle="Verify your invitation details to join as a Team Member."
    >
      {validating ? (
        <LoadingState label="Validating invitation link..." />
      ) : tokenError ? (
        <div className="space-y-4">
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-[var(--radius-control)] border border-[var(--color-error)]/30 bg-[var(--color-error-bg)] p-3.5 text-[13px] text-[var(--color-error-text)]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{tokenError}</span>
          </div>

          <Link to="/login" className="block">
            <Button variant="outline" size="lg" className="w-full">
              Go to login
            </Button>
          </Link>
        </div>
      ) : acceptedInfo ? (
        <div className="space-y-4">
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-[var(--radius-control)] bg-[var(--color-success-bg)] p-3.5 text-[13px] text-[var(--color-success-text)]"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">Invitation accepted</p>
              <p className="mt-1">
                <strong>{acceptedInfo.email}</strong> has joined{' '}
                <strong>{acceptedInfo.workspaceName}</strong> as a Team Member.
              </p>
            </div>
          </div>

          <Link to="/login" className="block">
            <Button size="lg" className="w-full">
              Continue to login
            </Button>
          </Link>
        </div>
      ) : (
        details && (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
                  Workspace
                </span>
                <Badge tone="accent" icon={<Shield className="h-3.5 w-3.5" />}>
                  Team Member
                </Badge>
              </div>
              <p className="mt-1 font-semibold text-[var(--color-text-primary)]">
                {details.workspaceName}
              </p>
              <p className="mt-0.5 text-[13px] text-[var(--color-text-secondary)]">
                Invited email: <strong>{details.email}</strong>
              </p>
            </div>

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
              label="Full name"
              placeholder="Your full name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              error={fieldErrors.fullName}
              required
            />

            <PasswordInput
              label="Create password"
              placeholder="At least 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={fieldErrors.password}
              required
            />

            <Button type="submit" size="lg" loading={submitting} className="w-full">
              Accept invitation
            </Button>
          </form>
        )
      )}
    </AuthLayout>
  );
}
