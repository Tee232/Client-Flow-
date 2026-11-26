import { useEffect, useState, type FormEvent } from 'react';
import { Button, Drawer, Input } from '../ui';
import { createInvitation, InvitationError } from '../../services/invitationService';
import type { Invitation, WorkspaceRole } from '../../types';
import { CheckCircle2, Copy, Mail } from 'lucide-react';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface InviteMemberDrawerProps {
  open: boolean;
  onClose: () => void;
  workspaceId: string;
  actorRole: WorkspaceRole;
  actorUserId: string;
  onInvited: (invitation: Invitation) => void;
}

export function InviteMemberDrawer({
  open,
  onClose,
  workspaceId,
  actorRole,
  actorUserId,
  onInvited,
}: InviteMemberDrawerProps) {
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [previewAcceptUrl, setPreviewAcceptUrl] = useState<string | null>(null);
  const [invitedEmail, setInvitedEmail] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) {
      setEmail('');
      setEmailError(null);
      setFormError(null);
      setSubmitting(false);
      setPreviewAcceptUrl(null);
      setInvitedEmail(null);
      setCopied(false);
    }
  }, [open]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();

    if (!trimmed) {
      setEmailError('Email address is required.');
      return;
    }
    if (!EMAIL_PATTERN.test(trimmed)) {
      setEmailError('Enter a valid work email address.');
      return;
    }

    setEmailError(null);
    setFormError(null);
    setSubmitting(true);

    try {
      const result = await createInvitation({
        workspaceId,
        email: trimmed,
        actorRole,
        actorUserId,
      });
      setInvitedEmail(result.invitation.email);
      setPreviewAcceptUrl(result.previewAcceptUrl ?? null);
      setEmail('');
      onInvited(result.invitation);
    } catch (err) {
      setFormError(
        err instanceof InvitationError ? err.message : 'Unable to send invitation right now.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = async () => {
    if (!previewAcceptUrl || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(previewAcceptUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="Invite team member"
      description="Send a workspace invitation to collaborate on ClientFlow projects."
      size="md"
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            {invitedEmail ? 'Done' : 'Cancel'}
          </Button>
          {!invitedEmail && (
            <Button type="submit" form="invite-member-form" loading={submitting}>
              Send invitation
            </Button>
          )}
        </div>
      }
    >
      <div className="space-y-5">
        {formError && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
          >
            {formError}
          </div>
        )}

        {invitedEmail ? (
          <div className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/30">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  Invitation sent to {invitedEmail}
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  The invitation is valid for 7 days and assigns the Team Member role upon acceptance.
                </p>
              </div>
            </div>

            {previewAcceptUrl && (
              <div className="space-y-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-3">
                <p className="text-xs font-medium text-[var(--text-secondary)]">
                  Preview acceptance link
                </p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 truncate rounded bg-[var(--bg-muted)] px-2 py-1 text-xs text-[var(--text-primary)]">
                    {previewAcceptUrl}
                  </code>
                  <Button type="button" variant="secondary" size="sm" onClick={handleCopy}>
                    <Copy className="h-3.5 w-3.5" />
                    {copied ? 'Copied' : 'Copy'}
                  </Button>
                </div>
              </div>
            )}

            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                setInvitedEmail(null);
                setPreviewAcceptUrl(null);
                setCopied(false);
              }}
            >
              Invite another member
            </Button>
          </div>
        ) : (
          <form id="invite-member-form" onSubmit={handleSubmit} noValidate className="space-y-4">
            <Input
              id="invite-email"
              label="Work email address"
              type="email"
              placeholder="colleague@clientflow.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (emailError) setEmailError(null);
              }}
              error={emailError ?? undefined}
              required
              autoFocus
            />

            <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-muted)]/50 p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                <Mail className="h-3.5 w-3.5 text-[var(--text-brand)]" />
                Assigned role: Team Member
              </div>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                Invited members can view assigned projects, collaborate on files and links, and manage
                their own profile. Owner-level workspace and billing controls remain restricted.
              </p>
            </div>
          </form>
        )}
      </div>
    </Drawer>
  );
}
