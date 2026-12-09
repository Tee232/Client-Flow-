import { AlertCircle, Check, ChevronDown, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { getMemberInitials } from './MemberAvatarStack';
import {
  ProjectError,
  createProject,
  updateProject,
  type WorkspaceAssignee,
} from '../../services/projectService';
import type { Project, ProjectStatus, WorkspaceRole } from '../../types';
import { Button, Drawer, Input, Select, Textarea } from '../ui';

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
  const [memberPickerOpen, setMemberPickerOpen] = useState(false);
  const [memberSearch, setMemberSearch] = useState('');
  const memberPickerRef = useRef<HTMLDivElement>(null);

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
    setMemberPickerOpen(false);
    setMemberSearch('');
  }, [open, isEdit, project]);

  useEffect(() => {
    if (!memberPickerOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (memberPickerRef.current && !memberPickerRef.current.contains(event.target as Node)) {
        setMemberPickerOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMemberPickerOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [memberPickerOpen]);

  const toggleMember = (memberId: string) => {
    setSelectedMemberIds((prev) =>
      prev.includes(memberId)
        ? prev.filter((id) => id !== memberId)
        : [...prev, memberId]
    );
  };

  const selectedMembers = useMemo(
    () => assignees.filter((member) => selectedMemberIds.includes(member.id)),
    [assignees, selectedMemberIds]
  );

  const filteredAssignees = useMemo(() => {
    const query = memberSearch.trim().toLowerCase();
    if (!query) return assignees;
    return assignees.filter((member) => member.full_name.toLowerCase().includes(query));
  }, [assignees, memberSearch]);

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
      size="xl"
      floating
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

        <div className="flex flex-col gap-1.5" ref={memberPickerRef}>
          <label
            htmlFor="project-assignees-trigger"
            className="text-[14px] font-semibold text-[var(--color-text-primary)]"
          >
            Assigned team members
          </label>

          <div className="relative">
            <button
              id="project-assignees-trigger"
              type="button"
              aria-haspopup="listbox"
              aria-expanded={memberPickerOpen}
              aria-controls="project-assignees-listbox"
              onClick={() => setMemberPickerOpen((prev) => !prev)}
              className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-left text-[14px] text-[var(--color-text-primary)] transition-[border-color,box-shadow,background-color] duration-150 hover:border-[var(--color-border-strong)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/25 focus:border-[var(--color-primary)] cursor-pointer"
            >
              <span className="min-w-0 flex-1">
                {selectedMembers.length === 0 ? (
                  <span className="text-[var(--color-text-muted)]">Select team members...</span>
                ) : (
                  <span className="flex flex-wrap items-center gap-1.5">
                    {selectedMembers.slice(0, 3).map((member) => (
                      <span
                        key={member.id}
                        className="inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--color-primary-subtle)] px-2 py-1 text-[12px] font-semibold text-[var(--color-primary)]"
                      >
                        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--color-surface)] text-[10px] font-bold text-[var(--color-primary)] ring-1 ring-[var(--color-border)]">
                          {getMemberInitials(member.full_name)}
                        </span>
                        <span className="max-w-[120px] truncate">{member.full_name}</span>
                      </span>
                    ))}
                    {selectedMembers.length > 3 && (
                      <span className="text-[12px] font-semibold text-[var(--color-text-secondary)]">
                        +{selectedMembers.length - 3} more
                      </span>
                    )}
                  </span>
                )}
              </span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-[var(--color-text-secondary)] transition-transform duration-150 ${memberPickerOpen ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>

            {memberPickerOpen && (
              <div
                id="project-assignees-listbox"
                role="listbox"
                aria-multiselectable="true"
                aria-label="Assign team members"
                className="absolute z-30 mt-1.5 w-full rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] p-2 shadow-[var(--shadow-md)]"
              >
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]" aria-hidden="true" />
                  <input
                    type="text"
                    value={memberSearch}
                    onChange={(e) => setMemberSearch(e.target.value)}
                    placeholder="Search members..."
                    aria-label="Search team members"
                    className="h-10 w-full rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-bg)] py-2 pl-9 pr-3 text-[13px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/25"
                  />
                </div>

                <div className="mt-2 max-h-60 overflow-y-auto pr-1">
                  {assignees.length === 0 ? (
                    <p className="px-2 py-3 text-[13px] text-[var(--color-text-muted)]">
                      No workspace members available for assignment.
                    </p>
                  ) : filteredAssignees.length === 0 ? (
                    <p className="px-2 py-3 text-[13px] text-[var(--color-text-muted)]">
                      No members match “{memberSearch.trim()}”.
                    </p>
                  ) : (
                    <ul className="space-y-0.5">
                      {filteredAssignees.map((member) => {
                        const selected = selectedMemberIds.includes(member.id);
                        return (
                          <li key={member.id}>
                            <button
                              type="button"
                              role="option"
                              aria-selected={selected}
                              onClick={() => toggleMember(member.id)}
                              className={`flex w-full items-center gap-3 rounded-[var(--radius-xs)] px-2.5 py-2 text-left transition-colors duration-150 cursor-pointer ${
                                selected
                                  ? 'bg-[var(--color-surface-secondary)]'
                                  : 'hover:bg-[var(--color-surface-secondary)]'
                              }`}
                            >
                              <span
                                className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border ${
                                  selected
                                    ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-white'
                                    : 'border-[var(--color-border-strong)] bg-[var(--color-surface)] text-transparent'
                                }`}
                                aria-hidden="true"
                              >
                                <Check className="h-3 w-3" />
                              </span>
                              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary-subtle)] text-[10px] font-bold text-[var(--color-primary)] ring-1 ring-[var(--color-border)]">
                                {getMemberInitials(member.full_name)}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-[13px] font-semibold text-[var(--color-text-primary)]">
                                  {member.full_name}
                                </span>
                                <span className="block truncate text-[11px] text-[var(--color-text-muted)]">
                                  {member.role}
                                </span>
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-3">
            <p className="text-[12px] text-[var(--color-text-muted)]">
              {selectedMembers.length === 0
                ? 'No team members assigned yet.'
                : `${selectedMembers.length} selected: ${selectedMembers.map((m) => m.full_name).join(', ')}`}
            </p>
            {selectedMembers.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedMemberIds([])}
                className="inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Clear
              </button>
            )}
          </div>
        </div>
      </form>
    </Drawer>
  );
}
