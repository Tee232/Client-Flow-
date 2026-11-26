import { AlertCircle } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import {
  ProjectError,
  createProject,
  type WorkspaceAssignee,
} from '../../services/projectService';
import type { Project, ProjectStatus, WorkspaceRole } from '../../types';
import { Button, Input, Modal, Select, Textarea } from '../ui';

const STATUS_OPTIONS = [
  { value: 'Not started', label: 'Not started' },
  { value: 'In progress', label: 'In progress' },
  { value: 'In review', label: 'In review' },
  { value: 'Completed', label: 'Completed' },
  { value: 'On hold', label: 'On hold' },
];

export interface CreateProjectModalProps {
  open: boolean;
  onClose: () => void;
  workspaceId: string;
  actorRole: WorkspaceRole;
  assignees: WorkspaceAssignee[];
  onCreated: (project: Project) => void;
}

/**
 * Owner-only modal for creating a new workspace project with validation.
 */
export function CreateProjectModal({
  open,
  onClose,
  workspaceId,
  actorRole,
  assignees,
  onCreated,
}: CreateProjectModalProps) {
  const [name, setName] = useState('');
  const [clientName, setClientName] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('Not started');
  const [progress, setProgress] = useState('0');
  const [dueDate, setDueDate] = useState('');
  const [assignedTo, setAssignedTo] = useState('');

  const [errors, setErrors] = useState<{
    name?: string;
    clientName?: string;
    progress?: string;
    dueDate?: string;
  }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const resetForm = () => {
    setName('');
    setClientName('');
    setDescription('');
    setStatus('Not started');
    setProgress('0');
    setDueDate('');
    setAssignedTo('');
    setErrors({});
    setSubmitError(null);
  };

  const handleClose = () => {
    resetForm();
    onClose();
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
      const created = await createProject({
        workspaceId,
        actorRole,
        name,
        client_name: clientName,
        description,
        status,
        progress: parsedProgress,
        due_date: dueDate,
        assigned_to: assignedTo || null,
      });
      resetForm();
      onCreated(created);
    } catch (error) {
      setSubmitError(
        error instanceof ProjectError
          ? error.message
          : 'Unable to create project. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const assigneeOptions = [
    { value: '', label: 'Unassigned' },
    ...assignees.map((member) => ({
      value: member.id,
      label: `${member.full_name} (${member.role})`,
    })),
  ];

  return (
    <Modal
      open={open}
      onClose={handleClose}
      size="lg"
      title="Create project"
      description="Add a client project to your workspace."
      footer={
        <>
          <Button variant="outline" onClick={handleClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="create-project-form" loading={submitting}>
            Create project
          </Button>
        </>
      }
    >
      <form id="create-project-form" onSubmit={handleSubmit} noValidate className="space-y-4">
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
            label="Due date"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            error={errors.dueDate}
            required
          />
          <Select
            label="Assigned team member"
            value={assignedTo}
            onChange={(e) => setAssignedTo(e.target.value)}
            options={assigneeOptions}
          />
        </div>
      </form>
    </Modal>
  );
}
