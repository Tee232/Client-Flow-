import { AlertCircle } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Button, Modal, PasswordInput, useToast } from '../ui';
import { useAuth } from '../../hooks/useAuth';
import { AuthError } from '../../services/authService';

const MIN_PASSWORD_LENGTH = 8;

interface ChangePasswordModalProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Centred modal dialog for updating the authenticated user's password.
 */
export function ChangePasswordModal({ open, onClose }: ChangePasswordModalProps) {
  const { changePassword } = useAuth();
  const { pushToast } = useToast();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{
    currentPassword?: string;
    newPassword?: string;
    confirmPassword?: string;
  }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setFieldErrors({});
      setSubmitError(null);
      setSubmitting(false);
    }
  }, [open]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    const nextErrors: {
      currentPassword?: string;
      newPassword?: string;
      confirmPassword?: string;
    } = {};

    if (!currentPassword) {
      nextErrors.currentPassword = 'Current password is required.';
    }

    if (!newPassword) {
      nextErrors.newPassword = 'New password is required.';
    } else if (newPassword.length < MIN_PASSWORD_LENGTH) {
      nextErrors.newPassword = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
    } else if (currentPassword && newPassword === currentPassword) {
      nextErrors.newPassword = 'New password must be different from your current password.';
    }

    if (!confirmPassword) {
      nextErrors.confirmPassword = 'Please confirm your new password.';
    } else if (newPassword !== confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      await changePassword(currentPassword, newPassword);
      pushToast({
        title: 'Password changed successfully.',
        variant: 'success',
      });
      onClose();
    } catch (err) {
      setSubmitError(
        err instanceof AuthError ? err.message : 'Unable to change password right now.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => !submitting && onClose()}
      title="Change password"
      description="Enter your current password and choose a new password (minimum 8 characters)."
      size="md"
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="change-password-form" loading={submitting}>
            Update password
          </Button>
        </div>
      }
    >
      <form id="change-password-form" onSubmit={handleSubmit} noValidate className="space-y-4">
        {submitError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-[var(--radius-control)] border border-[var(--color-error)]/30 bg-[var(--color-error-bg)] px-3.5 py-2.5 text-[13px] text-[var(--color-error-text)]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{submitError}</span>
          </div>
        )}

        <PasswordInput
          id="current-password"
          label="Current Password"
          placeholder="Enter current password"
          value={currentPassword}
          onChange={(e) => {
            setCurrentPassword(e.target.value);
            if (fieldErrors.currentPassword) {
              setFieldErrors((prev) => ({ ...prev, currentPassword: undefined }));
            }
          }}
          error={fieldErrors.currentPassword}
          required
          autoComplete="current-password"
        />

        <PasswordInput
          id="new-password"
          label="New Password"
          placeholder="At least 8 characters"
          value={newPassword}
          onChange={(e) => {
            setNewPassword(e.target.value);
            if (fieldErrors.newPassword) {
              setFieldErrors((prev) => ({ ...prev, newPassword: undefined }));
            }
          }}
          error={fieldErrors.newPassword}
          required
          autoComplete="new-password"
        />

        <PasswordInput
          id="confirm-new-password"
          label="Confirm New Password"
          placeholder="Re-enter new password"
          value={confirmPassword}
          onChange={(e) => {
            setConfirmPassword(e.target.value);
            if (fieldErrors.confirmPassword) {
              setFieldErrors((prev) => ({ ...prev, confirmPassword: undefined }));
            }
          }}
          error={fieldErrors.confirmPassword}
          required
          autoComplete="new-password"
        />
      </form>
    </Modal>
  );
}
