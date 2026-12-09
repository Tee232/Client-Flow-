import { useEffect, useState, type FormEvent } from 'react';
import { Button, Drawer, Input, Select } from '../ui';
import { TeamError, updateWorkspaceMember } from '../../services/teamService';
import type { WorkspaceMember, WorkspaceRole } from '../../types';
import {
  PREDEFINED_PROFESSIONAL_TITLES,
  PROFESSIONAL_TITLE_SELECT_OPTIONS,
  resolveTitleSelection,
} from './professionalTitles';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface EditMemberDrawerProps {
  member: WorkspaceMember | null;
  open: boolean;
  onClose: () => void;
  workspaceId: string;
  actorUserId: string;
  actorRole: WorkspaceRole;
  isSelf: boolean;
  onUpdated: (updated: WorkspaceMember) => void;
}

export function EditMemberDrawer({
  member,
  open,
  onClose,
  workspaceId,
  actorUserId,
  actorRole,
  isSelf,
  onUpdated,
}: EditMemberDrawerProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [titleOption, setTitleOption] = useState<string>(PREDEFINED_PROFESSIONAL_TITLES[0]);
  const [customTitle, setCustomTitle] = useState('');
  const [role, setRole] = useState<WorkspaceRole>('Member');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (member && open) {
      const resolved = resolveTitleSelection(member.job_title);
      setFullName(member.profile?.full_name ?? '');
      setEmail(member.profile?.email ?? '');
      setTitleOption(resolved.selectedOption);
      setCustomTitle(resolved.customTitle);
      setRole(member.role);
      setError(null);
      setSubmitting(false);
    }
  }, [member, open]);

  if (!member) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const resolvedTitle = titleOption === 'Other' ? customTitle.trim() : titleOption;

    if (!trimmedName) {
      setError('Full name is required.');
      return;
    }
    if (!trimmedEmail || !EMAIL_PATTERN.test(trimmedEmail)) {
      setError('Enter a valid email address.');
      return;
    }
    if (titleOption === 'Other' && !resolvedTitle) {
      setError('Enter a custom professional title.');
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      const updated = await updateWorkspaceMember({
        workspaceId,
        memberId: member.id,
        actorUserId,
        actorRole,
        fullName: trimmedName,
        email: trimmedEmail,
        jobTitle: resolvedTitle,
        role,
      });
      onUpdated(updated);
      onClose();
    } catch (err) {
      setError(err instanceof TeamError ? err.message : 'Unable to update member details.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="Edit team member"
      description="Update workspace member details and role assignment."
      size="md"
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="edit-member-form" loading={submitting}>
            Save changes
          </Button>
        </div>
      }
    >
      <form id="edit-member-form" onSubmit={handleSubmit} noValidate className="space-y-4">
        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
          >
            {error}
          </div>
        )}

        <Input
          id="edit-member-name"
          label="Full name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          required
        />

        <Input
          id="edit-member-email"
          label="Work email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <Select
          id="edit-member-title"
          label="Professional title"
          value={titleOption}
          onChange={(e) => setTitleOption(e.target.value)}
          options={PROFESSIONAL_TITLE_SELECT_OPTIONS}
        />

        {titleOption === 'Other' && (
          <Input
            id="edit-member-custom-title"
            label="Custom professional title"
            placeholder="e.g. Motion Designer"
            value={customTitle}
            onChange={(e) => setCustomTitle(e.target.value)}
            required
          />
        )}

        <Select
          id="edit-member-role"
          label="Workspace role"
          value={role}
          disabled={isSelf}
          onChange={(e) => setRole(e.target.value as WorkspaceRole)}
          options={[
            { label: 'Member', value: 'Member' },
            { label: 'Owner', value: 'Owner' },
          ]}
        />
        {isSelf && (
          <p className="text-xs text-[var(--color-text-muted)]">
            Your own Workspace Owner role cannot be downgraded here.
          </p>
        )}
      </form>
    </Drawer>
  );
}
