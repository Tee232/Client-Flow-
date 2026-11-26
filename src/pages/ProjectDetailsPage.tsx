import { AlertCircle, ArrowLeft, Calendar, Trash2, User } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '../components/layout';
import { formatProjectDate } from '../components/projects';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  LoadingState,
  Modal,
  Select,
  StatusBadge,
  Textarea,
  useToast,
} from '../components/ui';
import { usePermissions } from '../hooks/usePermissions';
import { useWorkspace } from '../hooks/useWorkspace';
import {
  ProjectError,
  deleteProject,
  getProjectById,
  isProjectOverdue,
  listWorkspaceAssignees,
  updateProject,
  type WorkspaceAssignee,
} from '../services/projectService';
import type { Project, ProjectStatus } from '../types';

const STATUS_OPTIONS = [
  { value: 'Not started', label: 'Not started' },
  { value: 'In progress', label: 'In progress' },
  { value: 'In review', label: 'In review' },
  { value: 'Completed', label: 'Completed' },
  { value: 'On hold', label: 'On hold' },
];

/**
 * Displays and updates individual project details according to workspace role permissions.
 */
export function ProjectDetailsPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const { workspace, user, role, isLoading: workspaceLoading } = useWorkspace();
  const { isOwner, canDeleteProjects } = usePermissions();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const [project, setProject] = useState<Project | null>(null);
  const [assignees, setAssignees] = useState<WorkspaceAssignee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Editable form state
  const [name, setName] = useState('');
  const [clientName, setClientName] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('Not started');
  const [progress, setProgress] = useState('0');
  const [dueDate, setDueDate] = useState('');
  const [assignedTo, setAssignedTo] = useState('');

  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const hydrateForm = (record: Project) => {
    setName(record.name);
    setClientName(record.client_name);
    setDescription(record.description);
    setStatus(record.status);
    setProgress(String(record.progress));
    setDueDate(record.due_date);
    setAssignedTo(record.assigned_to ?? '');
  };

  const loadDetails = useCallback(async () => {
    if (workspaceLoading) return;
    if (!workspace?.id || !projectId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const [record, memberRows] = await Promise.all([
        getProjectById(workspace.id, projectId),
        listWorkspaceAssignees(workspace.id),
      ]);
      setProject(record);
      setAssignees(memberRows);
      if (record) {
        hydrateForm(record);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load project details.'
      );
    } finally {
      setLoading(false);
    }
  }, [workspace?.id, projectId, workspaceLoading]);

  useEffect(() => {
    void loadDetails();
  }, [loadDetails]);

  const isAssignedMember = Boolean(project && user && project.assigned_to === user.id);
  const canEditPermittedFields = isOwner || isAssignedMember;

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!workspace?.id || !project || !user?.id || !role) return;

    setSaveError(null);
    const parsedProgress = Number(progress);
    if (
      progress.trim() === '' ||
      Number.isNaN(parsedProgress) ||
      parsedProgress < 0 ||
      parsedProgress > 100
    ) {
      setSaveError('Progress must be between 0 and 100.');
      return;
    }

    if (isOwner && (!name.trim() || !clientName.trim() || !dueDate)) {
      setSaveError('Project name, client name, and due date are required.');
      return;
    }

    setSaving(true);
    try {
      const updated = await updateProject({
        workspaceId: workspace.id,
        projectId: project.id,
        actorUserId: user.id,
        actorRole: role,
        ...(isOwner
          ? {
              name,
              client_name: clientName,
              due_date: dueDate,
              assigned_to: assignedTo || null,
            }
          : {}),
        description,
        status,
        progress: parsedProgress,
      });
      setProject(updated);
      hydrateForm(updated);
      pushToast({
        title: 'Project updated',
        description: `${updated.name} changes have been saved.`,
        variant: 'success',
      });
    } catch (err) {
      setSaveError(
        err instanceof ProjectError
          ? err.message
          : 'Unable to update project. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!workspace?.id || !project || !role) return;
    setDeleting(true);
    try {
      await deleteProject(workspace.id, project.id, role);
      pushToast({
        title: 'Project deleted',
        description: `${project.name} was removed from the workspace.`,
        variant: 'info',
      });
      navigate('/projects', { replace: true });
    } catch (err) {
      setSaveError(
        err instanceof ProjectError ? err.message : 'Unable to delete project.'
      );
      setDeleteModalOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  if (loading || workspaceLoading) {
    return <LoadingState label="Loading project details..." />;
  }

  if (error) {
    return (
      <div className="space-y-4">
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to projects</span>
        </Link>
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[var(--radius-card)] border border-[var(--color-error)]/30 bg-[var(--color-error-bg)] p-4 text-[14px] text-[var(--color-error-text)]"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="space-y-4">
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to projects</span>
        </Link>
        <EmptyState
          title="Project not found"
          description="This project does not exist or belongs to another workspace."
          action={
            <Button variant="outline" onClick={() => navigate('/projects')}>
              Return to projects
            </Button>
          }
        />
      </div>
    );
  }

  const overdue = isProjectOverdue(project);
  const assigneeOptions = [
    { value: '', label: 'Unassigned' },
    ...assignees.map((member) => ({
      value: member.id,
      label: `${member.full_name} (${member.role})`,
    })),
  ];

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/projects"
          className="mb-3 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to projects</span>
        </Link>

        <PageHeader
          title={project.name}
          description={`Client: ${project.client_name}`}
          actions={
            <>
              <StatusBadge status={project.status} />
              {overdue && <StatusBadge status="Overdue" />}
              {canDeleteProjects && (
                <Button
                  variant="destructive"
                  size="sm"
                  leftIcon={<Trash2 className="h-4 w-4" />}
                  onClick={() => setDeleteModalOpen(true)}
                >
                  Delete project
                </Button>
              )}
            </>
          }
        />
      </div>

      {!canEditPermittedFields && (
        <div
          role="status"
          className="rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] p-3.5 text-[13px] text-[var(--color-text-secondary)]"
        >
          Read-only view: only the assigned team member or a Workspace Owner can update this project.
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Project information</CardTitle>
              <CardDescription>
                {isOwner
                  ? 'Workspace Owners can edit all project details and team assignments.'
                  : isAssignedMember
                    ? 'As the assigned team member, you can update status, progress, and description.'
                    : 'Viewing workspace project details.'}
              </CardDescription>
            </div>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSave} noValidate className="space-y-4">
              {saveError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-[var(--radius-control)] border border-[var(--color-error)]/30 bg-[var(--color-error-bg)] p-3 text-[13px] text-[var(--color-error-text)]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{saveError}</span>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Project name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={!isOwner}
                  required
                />
                <Input
                  label="Client name"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  disabled={!isOwner}
                  required
                />
              </div>

              <Textarea
                label="Description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                disabled={!canEditPermittedFields}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <Select
                  label="Status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                  options={STATUS_OPTIONS}
                  disabled={!canEditPermittedFields}
                />
                <Input
                  label="Progress (%)"
                  type="number"
                  min={0}
                  max={100}
                  value={progress}
                  onChange={(e) => setProgress(e.target.value)}
                  disabled={!canEditPermittedFields}
                  required
                />
                <Input
                  label="Due date"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  disabled={!isOwner}
                  required
                />
                <Select
                  label="Assigned team member"
                  value={assignedTo}
                  onChange={(e) => setAssignedTo(e.target.value)}
                  options={assigneeOptions}
                  disabled={!isOwner}
                />
              </div>

              {canEditPermittedFields && (
                <div className="flex justify-end pt-2">
                  <Button type="submit" loading={saving}>
                    Save changes
                  </Button>
                </div>
              )}
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Summary</CardTitle>
              <CardDescription>Current timeline and ownership.</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="mb-1.5 flex items-center justify-between text-[13px]">
                <span className="text-[var(--color-text-secondary)]">Completion</span>
                <span className="font-semibold text-[var(--color-text-primary)]">
                  {project.progress}%
                </span>
              </div>
              <div
                className="h-2.5 overflow-hidden rounded-[var(--radius-pill)] bg-[var(--color-surface-secondary)]"
                role="progressbar"
                aria-valuenow={project.progress}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Project completion"
              >
                <div
                  className="h-full rounded-[var(--radius-pill)] bg-[var(--color-primary)] transition-[width] duration-200"
                  style={{ width: `${Math.min(100, Math.max(0, project.progress))}%` }}
                />
              </div>
            </div>

            <dl className="space-y-3 border-t border-[var(--color-border)] pt-4 text-[13px]">
              <div className="flex items-center justify-between gap-2">
                <dt className="inline-flex items-center gap-1.5 text-[var(--color-text-secondary)]">
                  <Calendar className="h-4 w-4" aria-hidden="true" />
                  <span>Due date</span>
                </dt>
                <dd className="font-semibold text-[var(--color-text-primary)]">
                  {formatProjectDate(project.due_date)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="inline-flex items-center gap-1.5 text-[var(--color-text-secondary)]">
                  <User className="h-4 w-4" aria-hidden="true" />
                  <span>Assignee</span>
                </dt>
                <dd className="font-semibold text-[var(--color-text-primary)]">
                  {project.assignee_name ?? 'Unassigned'}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      </div>

      <Modal
        open={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Delete project"
        description={`Are you sure you want to delete "${project.name}"? This action cannot be undone.`}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setDeleteModalOpen(false)}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              loading={deleting}
              onClick={() => void handleDelete()}
            >
              Delete project
            </Button>
          </>
        }
      >
        <p className="text-[14px] text-[var(--color-text-secondary)]">
          All project details for <strong>{project.client_name}</strong> will be permanently removed from this workspace.
        </p>
      </Modal>
    </div>
  );
}
