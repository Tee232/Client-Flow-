import { AlertCircle, ArrowLeft, CheckCircle2, Mail, Shield } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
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
  StatusBadge,
  useToast,
} from '../components/ui';
import { useWorkspace } from '../hooks/useWorkspace';
import { InvitationError, createInvitation } from '../services/invitationService';
import type { Invitation } from '../types';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Dedicated Owner-only page (/team/invitations/new) for inviting Team Members.
 */
export function InviteMemberPage() {
  const { workspace, user, role } = useWorkspace();
  const { pushToast } = useToast();

  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | undefined>();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [createdResult, setCreatedResult] = useState<{
    invitation: Invitation;
    previewAcceptUrl?: string;
  } | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);
    setCreatedResult(null);

    const trimmed = email.trim();
    if (!trimmed) {
      setEmailError('Email address is required.');
      return;
    }
    if (!EMAIL_PATTERN.test(trimmed)) {
      setEmailError('Enter a valid email address.');
      return;
    }

    if (!workspace?.id || !user?.id || !role) {
      setSubmitError('Active workspace session is required.');
      return;
    }

    setEmailError(undefined);
    setSubmitting(true);
    try {
      const result = await createInvitation({
        workspaceId: workspace.id,
        actorUserId: user.id,
        actorRole: role,
        email: trimmed,
        requestedRole: 'Member',
      });
      setCreatedResult(result);
      setEmail('');
      pushToast({
        title: 'Invitation sent',
        description: `Pending Team Member invitation created for ${result.invitation.email}.`,
        variant: 'success',
      });
    } catch (error) {
      setSubmitError(
        error instanceof InvitationError
          ? error.message
          : 'Unable to send invitation. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/team"
          className="mb-3 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to team</span>
        </Link>

        <PageHeader
          title="Invite Member"
          description={`Invite a new Team Member to join ${workspace?.name ?? 'your workspace'}.`}
        />
      </div>

      <div className="max-w-xl">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Send workspace invitation</CardTitle>
              <CardDescription>
                Only Workspace Owners can invite members. Invitations in V1 grant the Team Member role.
              </CardDescription>
            </div>
            <Badge tone="primary" icon={<Shield className="h-3.5 w-3.5" />}>
              Owner only
            </Badge>
          </CardHeader>

          <CardContent className="space-y-5">
            {createdResult && (
              <div
                role="status"
                className="space-y-2 rounded-[var(--radius-control)] bg-[var(--color-success-bg)] p-4 text-[13px] text-[var(--color-success-text)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <div>
                      <p className="font-semibold">Invitation created</p>
                      <p className="mt-0.5">
                        Sent to <strong>{createdResult.invitation.email}</strong>
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={createdResult.invitation.status} />
                </div>

                {createdResult.previewAcceptUrl && (
                  <p className="pt-1 text-[12px]">
                    Preview acceptance link:{' '}
                    <Link
                      to={createdResult.previewAcceptUrl}
                      className="font-semibold underline"
                    >
                      Open /invitations/accept
                    </Link>
                  </p>
                )}
              </div>
            )}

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
                label="Invitee email address"
                type="email"
                placeholder="teammate@agency.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={emailError}
                required
              />

              <div className="rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] p-3.5">
                <p className="text-[12px] font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
                  Assigned role
                </p>
                <p className="mt-1 text-[14px] font-semibold text-[var(--color-text-primary)]">
                  Team Member
                </p>
                <p className="mt-0.5 text-[12px] text-[var(--color-text-secondary)]">
                  Can view workspace projects and update assigned projects. Cannot invite members.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
                <Link to="/team">
                  <Button variant="outline" disabled={submitting}>
                    Cancel
                  </Button>
                </Link>
                <Button
                  type="submit"
                  loading={submitting}
                  leftIcon={<Mail className="h-4 w-4" />}
                >
                  Send invitation
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
