import { AlertCircle } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  ProjectError,
  createProject,
  updateProject,
  type WorkspaceAssignee,
} from '../../services/projectService';
import type { Project, ProjectStatus, WorkspaceRole } from '../../types';
import { Button, Checkbox, Drawer, Input, Select, Textarea } from '../ui';

const STATUS_OPTIONS = [
  { value: 'Not started', label: 'Not started' },
  { value: 'In progress', label: 'In progress' },
  { value: 'In review', label: 'In review' },
  { value: 'Completed', label: 'Completed' },
  { value: 'On hold', label: 'On hold' },
];

export interface ProjectFormDrawerProps {
  open: boolean;
  onClose: () => void;
  mode?: 'create' | 'edit';
  project?: Project | null;
  workspaceId: string;
  actorUserId?: string;
  actorRole: WorkspaceRole;
  actorName?: string;
  assignees: WorkspaceAssignee[];
  onSaved: (project: Project) => void;
}

/**
 * Owner-only right-side slide-in drawer for creating or editing a workspace project,
 * supporting multi-member assignment and full project metadata.
 */
export function ProjectFormDrawer({
  open,
  onClose,
  mode = 'create',
  project,
  workspaceId,
  actorUserId = '',
  actorRole,
  actorName,
  assignees,
  onSaved,
}: ProjectFormDrawerProps) {
  const isEdit = mode === 'edit' && Boolean(project);

  const [name, setName] = useState('');
  const [clientName, setClientName] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('Not started');
  const [progress, setProgress] = useState('0');
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState('');
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);

  const [errors, setErrors] = useState<{
    name?: string;
    clientName?: string;
    progress?: string;
    dueDate?: string;
  }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;

    if (isEdit && project) {
      setName(project.name);
      setClientName(project.client_name);
      setDescription(project.description);
      setStatus(project.status);
      setProgress(String(project.progress));
      setStartDate(project.start_date || project.created_at.slice(0, 10));
      setDueDate(project.due_date);
      setSelectedMemberIds(
        project.assigned_members.length > 0
          ? project.assigned_members.map((m) => m.user_id)
          : project.assigned_to
            ? [project.assigned_to]
            : []
      );
    } else {
      setName('');
      setClientName('');
      setDescription('');
      setStatus('Not started');
      setProgress('0');
      setStartDate(new Date().toISOString().slice(0, 10));
      setDueDate('');
      setSelectedMemberIds([]);
    }
    setErrors({});
    setSubmitError(null);
  }, [open, isEdit, project]);

  const toggleMember = (memberId: string) => {
    setSelectedMemberIds((prev) =>
      prev.includes(memberId)
        ? prev.filter((id) => id !== memberId)
        : [...prev, memberId]
    );
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    const nextErrors: typeof errors = {};
    if (!name.trim()) nextErrors.name = 'Project name is required.';
    if (!clientName.trim()) nextErrors.clientName = 'Client name is required.';
    if (!dueDate) nextErrors.dueDate = 'Due date is required.';

    const parsedProgress = Number(progress);
    if (
      progress.trim() === '' ||
      Number.isNaN(parsedProgress) ||
      parsedProgress < 0 ||
      parsedProgress > 100
    ) {
      nextErrors.progress = 'Progress must be a number between 0 and 100.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      if (isEdit && project) {
        const updated = await updateProject({
          workspaceId,
          projectId: project.id,
          actorUserId,
          actorRole,
          actorName,
          name,
          client_name: clientName,
          description,
          status,
          progress: parsedProgress,
          start_date: startDate,
          due_date: dueDate,
          assigned_member_ids: selectedMemberIds,
        });
        onSaved(updated);
      } else {
        const created = await createProject({
          workspaceId,
          actorRole,
          actorName,
          name,
          client_name: clientName,
          description,
          status,
          progress: parsedProgress,
          start_date: startDate,
          due_date: dueDate,
          assigned_to: selectedMemberIds[0] ?? null,
          assigned_member_ids: selectedMemberIds,
        });
        onSaved(created);
      }
    } catch (error) {
      setSubmitError(
        error instanceof ProjectError
          ? error.message
          : 'Unable to save project. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const formId = isEdit ? 'edit-project-drawer-form' : 'create-project-drawer-form';

  return (
    <Drawer
      open={open}
      onClose={onClose}
      size="lg"
      title={isEdit ? 'Edit project' : 'Create project'}
      description={
        isEdit
          ? 'Update project details, timeline, status, and assigned team members.'
          : 'Add a client project to your workspace.'
      }
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form={formId} loading={submitting}>
            {isEdit ? 'Save changes' : 'Create project'}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} noValidate className="space-y-4">
        {submitError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-[var(--radius-control)] border border-[var(--color-error)]/30 bg-[var(--color-error-bg)] p-3 text-[13px] text-[var(--color-error-text)]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{submitError}</span>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Project name"
            placeholder="e.g. Brand Identity Refresh"
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={errors.name}
            required
          />
          <Input
            label="Client name"
            placeholder="e.g. Northstar Goods"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            error={errors.clientName}
            required
          />
        </div>

        <Textarea
          label="Description"
          placeholder="Outline project scope, deliverables, and goals..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Status"
            value={status}
            onChange={(e) => setStatus(e.target.value as ProjectStatus)}
            options={STATUS_OPTIONS}
          />
          <Input
            label="Progress (%)"
            type="number"
            min={0}
            max={100}
            value={progress}
            onChange={(e) => setProgress(e.target.value)}
            error={errors.progress}
            required
          />
          <Input
            label="Start date"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
          <Input
            label="Due date"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            error={errors.dueDate}
            required
          />
        </div>

        <fieldset className="rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/50 p-3.5">
          <legend className="px-1 text-[13px] font-semibold text-[var(--color-text-primary)]">
            Assigned team members ({selectedMemberIds.length} selected)
          </legend>

          {assignees.length === 0 ? (
            <p className="py-2 text-[13px] text-[var(--color-text-muted)]">
              No workspace members available for assignment.
            </p>
          ) : (
            <div className="mt-1 grid grid-cols-1 gap-1 sm:grid-cols-2">
              {assignees.map((member) => (
                <Checkbox
                  key={member.id}
                  label={member.full_name}
                  description={member.role}
                  checked={selectedMemberIds.includes(member.id)}
                  onChange={() => toggleMember(member.id)}
                />
              ))}
            </div>
          )}
        </fieldset>
      </form>
    </Drawer>
  );
}
