import {
  Activity,
  AlertCircle,
  Archive,
  ArrowLeft,
  Calendar,
  Clock,
  Download,
  Edit3,
  ExternalLink,
  FileText,
  FolderOpen,
  Link2,
  MoreHorizontal,
  Plus,
  RotateCcw,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '../components/layout';
import {
  MemberAvatarStack,
  ProjectFormDrawer,
  formatProjectDate,
  getMemberInitials,
} from '../components/projects';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Checkbox,
  Drawer,
  DropdownMenu,
  EmptyState,
  Input,
  LoadingState,
  Select,
  StatusBadge,
  Textarea,
  useToast,
} from '../components/ui';
import { usePermissions } from '../hooks/usePermissions';
import { useWorkspace } from '../hooks/useWorkspace';
import {
  ProjectError,
  addProjectFile,
  addProjectLink,
  deactivateProject,
  deleteProject,
  getProjectById,
  isProjectOverdue,
  listWorkspaceAssignees,
  reactivateProject,
  removeProjectFile,
  removeProjectLink,
  removeProjectMember,
  updateProject,
  updateProjectFile,
  updateProjectLink,
  type WorkspaceAssignee,
} from '../services/projectService';
import type { Project, ProjectFile, ProjectLink, ProjectStatus } from '../types';

type ProjectTab = 'overview' | 'resources' | 'team' | 'activity';

const STATUS_OPTIONS = [
  { value: 'Not started', label: 'Not started' },
  { value: 'In progress', label: 'In progress' },
  { value: 'In review', label: 'In review' },
  { value: 'Completed', label: 'Completed' },
  { value: 'On hold', label: 'On hold' },
];

function formatTimestamp(isoString: string): string {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return isoString;
  return parsed.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

/**
 * Tabbed project details workspace supporting Overview, Files & Links, Team, and Activity,
 * with right-side slide-in drawers for editing, resource management, team assignment,
 * deactivation/reactivation, and deletion.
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
  const [activeTab, setActiveTab] = useState<ProjectTab>('overview');

  // Inline Overview editable form state
  const [name, setName] = useState('');
  const [clientName, setClientName] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('Not started');
  const [progress, setProgress] = useState('0');
  const [startDate, setStartDate] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Drawers
  const [editDrawerOpen, setEditDrawerOpen] = useState(false);
  const [deactivateDrawerOpen, setDeactivateDrawerOpen] = useState(false);
  const [deleteDrawerOpen, setDeleteDrawerOpen] = useState(false);
  const [mutatingState, setMutatingState] = useState(false);

  // File Drawer
  const [fileDrawerOpen, setFileDrawerOpen] = useState(false);
  const [editingFile, setEditingFile] = useState<ProjectFile | null>(null);
  const [fileName, setFileName] = useState('');
  const [fileType, setFileType] = useState('PDF');
  const [fileSize, setFileSize] = useState('1.0 MB');
  const [fileUrl, setFileUrl] = useState('');
  const [fileError, setFileError] = useState<string | null>(null);

  // Link Drawer
  const [linkDrawerOpen, setLinkDrawerOpen] = useState(false);
  const [editingLink, setEditingLink] = useState<ProjectLink | null>(null);
  const [linkTitle, setLinkTitle] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [linkCategory, setLinkCategory] = useState('Design');
  const [linkError, setLinkError] = useState<string | null>(null);

  // Assign Team Drawer
  const [teamDrawerOpen, setTeamDrawerOpen] = useState(false);
  const [selectedTeamIds, setSelectedTeamIds] = useState<string[]>([]);

  const hydrateForm = (record: Project) => {
    setName(record.name);
    setClientName(record.client_name);
    setDescription(record.description);
    setStatus(record.status);
    setProgress(String(record.progress));
    setStartDate(record.start_date || record.created_at.slice(0, 10));
    setDueDate(record.due_date);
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

  const isAssignedMember = Boolean(
    project &&
      user &&
      (project.assigned_to === user.id ||
        project.assigned_members.some((m) => m.user_id === user.id))
  );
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
        actorName: user.full_name,
        ...(isOwner
          ? {
              name,
              client_name: clientName,
              start_date: startDate,
              due_date: dueDate,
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

  const handleDeactivateToggle = async () => {
    if (!workspace?.id || !project || !user?.id || !role) return;
    setMutatingState(true);
    try {
      const updated =
        project.is_active !== false
          ? await deactivateProject({
              workspaceId: workspace.id,
              projectId: project.id,
              actorUserId: user.id,
              actorRole: role,
              actorName: user.full_name,
            })
          : await reactivateProject({
              workspaceId: workspace.id,
              projectId: project.id,
              actorUserId: user.id,
              actorRole: role,
              actorName: user.full_name,
            });
      setProject(updated);
      hydrateForm(updated);
      setDeactivateDrawerOpen(false);
      pushToast({
        title: updated.is_active ? 'Project reactivated' : 'Project deactivated',
        description: `${updated.name} is now ${updated.is_active ? 'active' : 'archived'}.`,
        variant: updated.is_active ? 'success' : 'info',
      });
    } catch (err) {
      pushToast({
        title: 'Action failed',
        description: err instanceof ProjectError ? err.message : 'Unable to update state.',
        variant: 'error',
      });
    } finally {
      setMutatingState(false);
    }
  };

  const handleDelete = async () => {
    if (!workspace?.id || !project || !role) return;
    setMutatingState(true);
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
      setDeleteDrawerOpen(false);
    } finally {
      setMutatingState(false);
    }
  };

  // File handlers
  const openAddFileDrawer = () => {
    setEditingFile(null);
    setFileName('');
    setFileType('PDF');
    setFileSize('1.0 MB');
    setFileUrl('');
    setFileError(null);
    setFileDrawerOpen(true);
  };

  const openEditFileDrawer = (file: ProjectFile) => {
    setEditingFile(file);
    setFileName(file.name);
    setFileType(file.file_type);
    setFileSize(file.size_label ?? '1.0 MB');
    setFileUrl(file.url ?? '');
    setFileError(null);
    setFileDrawerOpen(true);
  };

  const handleFileSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!workspace?.id || !project || !role || !user) return;
    setFileError(null);

    if (!fileName.trim()) {
      setFileError('File name is required.');
      return;
    }

    try {
      const updated = editingFile
        ? await updateProjectFile({
            workspaceId: workspace.id,
            projectId: project.id,
            fileId: editingFile.id,
            actorRole: role,
            actorName: user.full_name,
            name: fileName,
            file_type: fileType,
            size_label: fileSize,
            url: fileUrl,
          })
        : await addProjectFile({
            workspaceId: workspace.id,
            projectId: project.id,
            actorRole: role,
            actorName: user.full_name,
            name: fileName,
            file_type: fileType,
            size_label: fileSize,
            url: fileUrl,
          });
      setProject(updated);
      setFileDrawerOpen(false);
      pushToast({
        title: editingFile ? 'File updated' : 'File added',
        description: `${fileName.trim()} saved to project files.`,
        variant: 'success',
      });
    } catch (err) {
      setFileError(err instanceof ProjectError ? err.message : 'Unable to save file.');
    }
  };

  const handleRemoveFile = async (file: ProjectFile) => {
    if (!workspace?.id || !project || !role || !user) return;
    try {
      const updated = await removeProjectFile({
        workspaceId: workspace.id,
        projectId: project.id,
        fileId: file.id,
        actorRole: role,
        actorName: user.full_name,
      });
      setProject(updated);
      pushToast({
        title: 'File removed',
        description: `${file.name} removed from project.`,
        variant: 'info',
      });
    } catch (err) {
      pushToast({
        title: 'Unable to remove file',
        description: err instanceof ProjectError ? err.message : 'Please try again.',
        variant: 'error',
      });
    }
  };

  // Link handlers
  const openAddLinkDrawer = () => {
    setEditingLink(null);
    setLinkTitle('');
    setLinkUrl('https://');
    setLinkCategory('Design');
    setLinkError(null);
    setLinkDrawerOpen(true);
  };

  const openEditLinkDrawer = (link: ProjectLink) => {
    setEditingLink(link);
    setLinkTitle(link.title);
    setLinkUrl(link.url);
    setLinkCategory(link.category ?? 'Design');
    setLinkError(null);
    setLinkDrawerOpen(true);
  };

  const handleLinkSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!workspace?.id || !project || !role || !user) return;
    setLinkError(null);

    try {
      const updated = editingLink
        ? await updateProjectLink({
            workspaceId: workspace.id,
            projectId: project.id,
            linkId: editingLink.id,
            actorRole: role,
            actorName: user.full_name,
            title: linkTitle,
            url: linkUrl,
            category: linkCategory,
          })
        : await addProjectLink({
            workspaceId: workspace.id,
            projectId: project.id,
            actorRole: role,
            actorName: user.full_name,
            title: linkTitle,
            url: linkUrl,
            category: linkCategory,
          });
      setProject(updated);
      setLinkDrawerOpen(false);
      pushToast({
        title: editingLink ? 'Link updated' : 'Link added',
        description: `${linkTitle.trim()} added to project resources.`,
        variant: 'success',
      });
    } catch (err) {
      setLinkError(err instanceof ProjectError ? err.message : 'Unable to save link.');
    }
  };

  const handleRemoveLink = async (link: ProjectLink) => {
    if (!workspace?.id || !project || !role || !user) return;
    try {
      const updated = await removeProjectLink({
        workspaceId: workspace.id,
        projectId: project.id,
        linkId: link.id,
        actorRole: role,
        actorName: user.full_name,
      });
      setProject(updated);
      pushToast({
        title: 'Link removed',
        description: `${link.title} removed from project.`,
        variant: 'info',
      });
    } catch (err) {
      pushToast({
        title: 'Unable to remove link',
        description: err instanceof ProjectError ? err.message : 'Please try again.',
        variant: 'error',
      });
    }
  };

  // Team assignment handlers
  const openTeamDrawer = () => {
    if (!project) return;
    setSelectedTeamIds(project.assigned_members.map((m) => m.user_id));
    setTeamDrawerOpen(true);
  };

  const handleTeamSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!workspace?.id || !project || !user?.id || !role) return;
    setMutatingState(true);
    try {
      const updated = await updateProject({
        workspaceId: workspace.id,
        projectId: project.id,
        actorUserId: user.id,
        actorRole: role,
        actorName: user.full_name,
        assigned_member_ids: selectedTeamIds,
      });
      setProject(updated);
      hydrateForm(updated);
      setTeamDrawerOpen(false);
      pushToast({
        title: 'Team updated',
        description: 'Project team assignments saved.',
        variant: 'success',
      });
    } catch (err) {
      pushToast({
        title: 'Unable to update team',
        description: err instanceof ProjectError ? err.message : 'Please try again.',
        variant: 'error',
      });
    } finally {
      setMutatingState(false);
    }
  };

  const handleRemoveMember = async (memberId: string, memberName: string) => {
    if (!workspace?.id || !project || !user?.id || !role) return;
    try {
      const updated = await removeProjectMember({
        workspaceId: workspace.id,
        projectId: project.id,
        actorUserId: user.id,
        actorRole: role,
        actorName: user.full_name,
        memberId,
      });
      setProject(updated);
      hydrateForm(updated);
      pushToast({
        title: 'Member removed',
        description: `${memberName} was unassigned from ${project.name}.`,
        variant: 'info',
      });
    } catch (err) {
      pushToast({
        title: 'Unable to remove member',
        description: err instanceof ProjectError ? err.message : 'Please try again.',
        variant: 'error',
      });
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
  const isActive = project.is_active !== false;

  const tabs: Array<{ id: ProjectTab; label: string; count?: number }> = [
    { id: 'overview', label: 'Overview' },
    {
      id: 'resources',
      label: 'Files & Links',
      count: project.files.length + project.links.length,
    },
    { id: 'team', label: 'Team', count: project.assigned_members.length },
    { id: 'activity', label: 'Activity', count: project.activity.length },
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
            <div className="flex flex-wrap items-center gap-2.5">
              <StatusBadge status={project.status} />
              {overdue && <StatusBadge status="Overdue" />}
              {!isActive && <Badge tone="neutral">Deactivated</Badge>}
              <Badge tone="primary">{project.progress}% complete</Badge>

              {isOwner && (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<Edit3 className="h-4 w-4" />}
                    onClick={() => setEditDrawerOpen(true)}
                  >
                    Edit project
                  </Button>

                  <DropdownMenu
                    triggerLabel="More project actions"
                    trigger={
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]">
                        <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                      </span>
                    }
                    items={[
                      {
                        id: 'toggle-active',
                        label: isActive ? 'Deactivate project' : 'Reactivate project',
                        icon: isActive ? (
                          <Archive className="h-4 w-4" />
                        ) : (
                          <RotateCcw className="h-4 w-4" />
                        ),
                        destructive: isActive,
                        onSelect: () => setDeactivateDrawerOpen(true),
                      },
                      ...(canDeleteProjects
                        ? [
                            {
                              id: 'delete',
                              label: 'Delete project',
                              icon: <Trash2 className="h-4 w-4" />,
                              destructive: true,
                              onSelect: () => setDeleteDrawerOpen(true),
                            },
                          ]
                        : []),
                    ]}
                  />
                </>
              )}
            </div>
          }
        />
      </div>

      {!isActive && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-control)] border border-[var(--color-warning)]/30 bg-[var(--color-warning-bg)] p-3.5 text-[13px] text-[var(--color-warning-text)]"
        >
          <span>
            This project is currently deactivated and excluded from active workspace views.
          </span>
          {isOwner && (
            <Button
              size="sm"
              variant="outline"
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
              onClick={() => void handleDeactivateToggle()}
            >
              Reactivate project
            </Button>
          )}
        </div>
      )}

      {!canEditPermittedFields && (
        <div
          role="status"
          className="rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] p-3.5 text-[13px] text-[var(--color-text-secondary)]"
        >
          Read-only view: only an assigned team member or a Workspace Owner can update this project.
        </div>
      )}

      {/* Project Tabs */}
      <div
        role="tablist"
        aria-label="Project sections"
        className="flex flex-wrap gap-1 border-b border-[var(--color-border)]"
      >
        {tabs.map((tab) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex min-h-[44px] items-center gap-2 border-b-2 px-4 text-[14px] font-semibold transition-colors cursor-pointer ${
                selected
                  ? 'border-[var(--color-primary)] text-[var(--color-primary)]'
                  : 'border-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span className="rounded-[var(--radius-pill)] bg-[var(--color-surface-secondary)] px-2 py-0.5 text-[11px] font-semibold text-[var(--color-text-secondary)]">
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Overview */}
      {activeTab === 'overview' && (
        <div role="tabpanel" className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <div>
                <CardTitle>Project overview</CardTitle>
                <CardDescription>
                  {isOwner
                    ? 'Workspace Owners can update all project fields, timeline, and progress.'
                    : isAssignedMember
                      ? 'As an assigned team member, you can update status, progress, and description.'
                      : 'Viewing project scope and delivery status.'}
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
                    label="Start date"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    disabled={!isOwner}
                  />
                  <Input
                    label="Due date"
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    disabled={!isOwner}
                    required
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
                <CardTitle>Summary &amp; Dates</CardTitle>
                <CardDescription>Schedule, completion, and team snapshot.</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between text-[13px]">
                  <span className="text-[var(--color-text-secondary)]">Completion</span>
                  <span className="font-semibold tabular-nums text-[var(--color-text-primary)]">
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
                    className={`h-full rounded-[var(--radius-pill)] transition-[width] duration-200 ${
                      project.progress >= 100
                        ? 'bg-[var(--color-success)]'
                        : 'bg-[var(--color-primary)]'
                    }`}
                    style={{ width: `${Math.min(100, Math.max(0, project.progress))}%` }}
                  />
                </div>
              </div>

              <dl className="space-y-3 border-t border-[var(--color-border)] pt-4 text-[13px]">
                <div className="flex items-center justify-between gap-2">
                  <dt className="inline-flex items-center gap-1.5 text-[var(--color-text-secondary)]">
                    <Calendar className="h-4 w-4" aria-hidden="true" />
                    <span>Start date</span>
                  </dt>
                  <dd className="font-semibold text-[var(--color-text-primary)]">
                    {formatProjectDate(project.start_date)}
                  </dd>
                </div>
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
                    <Users className="h-4 w-4" aria-hidden="true" />
                    <span>Assigned team</span>
                  </dt>
                  <dd>
                    <MemberAvatarStack members={project.assigned_members} maxVisible={3} />
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="inline-flex items-center gap-1.5 text-[var(--color-text-secondary)]">
                    <Clock className="h-4 w-4" aria-hidden="true" />
                    <span>Created</span>
                  </dt>
                  <dd className="text-[12px] text-[var(--color-text-secondary)]">
                    {formatProjectDate(project.created_at.slice(0, 10))}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="inline-flex items-center gap-1.5 text-[var(--color-text-secondary)]">
                    <Clock className="h-4 w-4" aria-hidden="true" />
                    <span>Last updated</span>
                  </dt>
                  <dd className="text-[12px] text-[var(--color-text-secondary)]">
                    {formatTimestamp(project.updated_at)}
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Tab 2: Files & Links */}
      {activeTab === 'resources' && (
        <div role="tabpanel" className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Files Card */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Project files ({project.files.length})</CardTitle>
                <CardDescription>Documents, briefs, and deliverable packages.</CardDescription>
              </div>
              {isOwner && project.files.length > 0 && (
                <Button
                  size="sm"
                  leftIcon={<Plus className="h-4 w-4" />}
                  onClick={openAddFileDrawer}
                >
                  Add file
                </Button>
              )}
            </CardHeader>

            <CardContent>
              {project.files.length === 0 ? (
                <EmptyState
                  icon={<FolderOpen className="h-5 w-5" />}
                  title="No files attached"
                  description="Upload or attach project briefs, assets, and documents."
                  action={
                    isOwner ? (
                      <Button size="sm" onClick={openAddFileDrawer}>
                        Add file
                      </Button>
                    ) : undefined
                  }
                />
              ) : (
                <ul className="divide-y divide-[var(--color-border)]">
                  {project.files.map((file) => (
                    <li
                      key={file.id}
                      className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-[var(--color-primary-subtle)] text-[var(--color-primary)]">
                          <FileText className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate text-[14px] font-semibold text-[var(--color-text-primary)]">
                              {file.name}
                            </p>
                            <Badge tone="neutral">{file.file_type}</Badge>
                          </div>
                          <p className="mt-0.5 text-[12px] text-[var(--color-text-secondary)]">
                            {file.size_label ? `${file.size_label} • ` : ''}
                            Uploaded by {file.uploaded_by} on{' '}
                            {formatProjectDate(file.uploaded_at.slice(0, 10))}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <a
                          href={file.url ?? '#'}
                          download={file.name}
                          onClick={(e) => {
                            if (!file.url) {
                              e.preventDefault();
                              pushToast({
                                title: 'Download simulated',
                                description: `Prepared ${file.name} (${file.file_type}) in local preview.`,
                                variant: 'info',
                              });
                            }
                          }}
                          aria-label={`Download ${file.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-xs)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]"
                        >
                          <Download className="h-4 w-4" aria-hidden="true" />
                        </a>
                        {isOwner && (
                          <>
                            <button
                              type="button"
                              aria-label={`Edit ${file.name}`}
                              onClick={() => openEditFileDrawer(file)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-xs)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] cursor-pointer"
                            >
                              <Edit3 className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Remove ${file.name}`}
                              onClick={() => void handleRemoveFile(file)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-xs)] text-[var(--color-error-text)] hover:bg-[var(--color-error-bg)] cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* External Links Card */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle>External links ({project.links.length})</CardTitle>
                <CardDescription>Figma files, staging previews, and client docs.</CardDescription>
              </div>
              {isOwner && project.links.length > 0 && (
                <Button
                  size="sm"
                  leftIcon={<Plus className="h-4 w-4" />}
                  onClick={openAddLinkDrawer}
                >
                  Add link
                </Button>
              )}
            </CardHeader>

            <CardContent>
              {project.links.length === 0 ? (
                <EmptyState
                  icon={<Link2 className="h-5 w-5" />}
                  title="No links added"
                  description="Save external resources like Figma boards or staging URLs."
                  action={
                    isOwner ? (
                      <Button size="sm" onClick={openAddLinkDrawer}>
                        Add link
                      </Button>
                    ) : undefined
                  }
                />
              ) : (
                <ul className="divide-y divide-[var(--color-border)]">
                  {project.links.map((link) => (
                    <li
                      key={link.id}
                      className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-[var(--color-accent-subtle)] text-[var(--color-accent-foreground)]">
                          <Link2 className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <a
                              href={link.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 truncate text-[14px] font-semibold text-[var(--color-primary)] hover:underline"
                            >
                              <span>{link.title}</span>
                              <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            </a>
                            {link.category && <Badge tone="neutral">{link.category}</Badge>}
                          </div>
                          <p className="mt-0.5 truncate text-[12px] text-[var(--color-text-secondary)]">
                            {link.url} &bull; Added by {link.added_by}
                          </p>
                        </div>
                      </div>

                      {isOwner && (
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            aria-label={`Edit ${link.title}`}
                            onClick={() => openEditLinkDrawer(link)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-xs)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] cursor-pointer"
                          >
                            <Edit3 className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Remove ${link.title}`}
                            onClick={() => void handleRemoveLink(link)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-xs)] text-[var(--color-error-text)] hover:bg-[var(--color-error-bg)] cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Tab 3: Team */}
      {activeTab === 'team' && (
        <Card role="tabpanel">
          <CardHeader>
            <div>
              <CardTitle>Assigned team members ({project.assigned_members.length})</CardTitle>
              <CardDescription>
                Team members assigned to collaborate on this project.
              </CardDescription>
            </div>
            {isOwner && project.assigned_members.length > 0 && (
              <Button
                size="sm"
                leftIcon={<UserPlus className="h-4 w-4" />}
                onClick={openTeamDrawer}
              >
                Manage assignments
              </Button>
            )}
          </CardHeader>

          <CardContent>
            {project.assigned_members.length === 0 ? (
              <EmptyState
                icon={<Users className="h-5 w-5" />}
                title="No team members assigned"
                description="Assign workspace owners or team members to collaborate on this project."
                action={
                  isOwner ? (
                    <Button size="sm" onClick={openTeamDrawer}>
                      Assign team members
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              <ul className="divide-y divide-[var(--color-border)]">
                {project.assigned_members.map((member) => (
                  <li
                    key={member.user_id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary-subtle)] text-[12px] font-bold text-[var(--color-primary)]"
                        aria-hidden="true"
                      >
                        {getMemberInitials(member.full_name)}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-[14px] font-semibold text-[var(--color-text-primary)]">
                            {member.full_name}
                          </p>
                          <Badge tone={member.role === 'Owner' ? 'primary' : 'neutral'}>
                            {member.role}
                          </Badge>
                        </div>
                        <p className="text-[12px] text-[var(--color-text-secondary)]">
                          {member.email} &bull; Assigned{' '}
                          {formatProjectDate(member.assigned_at.slice(0, 10))}
                        </p>
                      </div>
                    </div>

                    {isOwner && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => void handleRemoveMember(member.user_id, member.full_name)}
                        aria-label={`Remove ${member.full_name} from project`}
                        className="text-[var(--color-error-text)] hover:bg-[var(--color-error-bg)]"
                      >
                        Remove
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {/* Tab 4: Activity */}
      {activeTab === 'activity' && (
        <Card role="tabpanel">
          <CardHeader>
            <div>
              <CardTitle>Activity history</CardTitle>
              <CardDescription>
                Audit log of creation, status changes, progress updates, team changes, and resources.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {project.activity.length === 0 ? (
              <EmptyState
                icon={<Activity className="h-5 w-5" />}
                title="No activity recorded yet"
                description="Project changes and updates will appear here chronologically."
              />
            ) : (
              <ol className="space-y-4">
                {project.activity.map((entry) => (
                  <li key={entry.id} className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--color-surface-secondary)] text-[var(--color-primary)]">
                      <Activity className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1 border-b border-[var(--color-border)] pb-3 last:border-b-0 last:pb-0">
                      <p className="text-[14px] font-medium text-[var(--color-text-primary)]">
                        {entry.message}
                      </p>
                      <p className="mt-0.5 text-[12px] text-[var(--color-text-secondary)]">
                        {entry.actor_name} &bull; {formatTimestamp(entry.created_at)}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>
      )}

      {/* Edit project right-side drawer */}
      {workspace?.id && role && isOwner && (
        <ProjectFormDrawer
          open={editDrawerOpen}
          onClose={() => setEditDrawerOpen(false)}
          mode="edit"
          project={project}
          workspaceId={workspace.id}
          actorUserId={user?.id}
          actorRole={role}
          actorName={user?.full_name}
          assignees={assignees}
          onSaved={(updated) => {
            setProject(updated);
            hydrateForm(updated);
            setEditDrawerOpen(false);
            pushToast({
              title: 'Project updated',
              description: `${updated.name} changes have been saved.`,
              variant: 'success',
            });
          }}
        />
      )}

      {/* Add / Edit File drawer */}
      <Drawer
        open={fileDrawerOpen}
        onClose={() => setFileDrawerOpen(false)}
        title={editingFile ? 'Edit file details' : 'Add project file'}
        description="Attach a document or upload file metadata to this project."
        footer={
          <>
            <Button variant="outline" onClick={() => setFileDrawerOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="project-file-form">
              {editingFile ? 'Save file' : 'Add file'}
            </Button>
          </>
        }
      >
        <form id="project-file-form" onSubmit={handleFileSubmit} noValidate className="space-y-4">
          {fileError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-[var(--radius-control)] border border-[var(--color-error)]/30 bg-[var(--color-error-bg)] p-3 text-[13px] text-[var(--color-error-text)]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{fileError}</span>
            </div>
          )}

          {!editingFile && (
            <div>
              <label
                htmlFor="file-picker"
                className="mb-1.5 block text-[14px] font-medium text-[var(--color-text-primary)]"
              >
                Choose file (optional)
              </label>
              <input
                id="file-picker"
                type="file"
                onChange={(e) => {
                  const picked = e.target.files?.[0];
                  if (!picked) return;
                  setFileName(picked.name);
                  const ext = picked.name.split('.').pop()?.toUpperCase() || 'FILE';
                  setFileType(ext);
                  const mb = (picked.size / (1024 * 1024)).toFixed(2);
                  setFileSize(`${mb === '0.00' ? '0.01' : mb} MB`);
                }}
                className="block w-full text-[13px] text-[var(--color-text-secondary)] file:mr-3 file:rounded-[var(--radius-xs)] file:border file:border-[var(--color-border)] file:bg-[var(--color-surface-secondary)] file:px-3 file:py-1.5 file:text-[13px] file:font-semibold file:text-[var(--color-text-primary)]"
              />
            </div>
          )}

          <Input
            label="File name"
            placeholder="e.g. Campaign-Creative-Brief.pdf"
            value={fileName}
            onChange={(e) => setFileName(e.target.value)}
            required
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="File type"
              placeholder="PDF, ZIP, FIG"
              value={fileType}
              onChange={(e) => setFileType(e.target.value)}
            />
            <Input
              label="File size"
              placeholder="e.g. 2.4 MB"
              value={fileSize}
              onChange={(e) => setFileSize(e.target.value)}
            />
          </div>

          <Input
            label="Download URL (optional)"
            placeholder="https://..."
            value={fileUrl}
            onChange={(e) => setFileUrl(e.target.value)}
          />
        </form>
      </Drawer>

      {/* Add / Edit Link drawer */}
      <Drawer
        open={linkDrawerOpen}
        onClose={() => setLinkDrawerOpen(false)}
        title={editingLink ? 'Edit link' : 'Add external link'}
        description="Save a link to Figma, Google Docs, or staging previews."
        footer={
          <>
            <Button variant="outline" onClick={() => setLinkDrawerOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="project-link-form">
              {editingLink ? 'Save link' : 'Add link'}
            </Button>
          </>
        }
      >
        <form id="project-link-form" onSubmit={handleLinkSubmit} noValidate className="space-y-4">
          {linkError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-[var(--radius-control)] border border-[var(--color-error)]/30 bg-[var(--color-error-bg)] p-3 text-[13px] text-[var(--color-error-text)]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{linkError}</span>
            </div>
          )}

          <Input
            label="Link title"
            placeholder="e.g. Figma Design System"
            value={linkTitle}
            onChange={(e) => setLinkTitle(e.target.value)}
            required
          />

          <Input
            label="URL"
            type="url"
            placeholder="https://www.figma.com/file/..."
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            required
          />

          <Input
            label="Category"
            placeholder="Design, Brief, Staging"
            value={linkCategory}
            onChange={(e) => setLinkCategory(e.target.value)}
          />
        </form>
      </Drawer>

      {/* Manage Team Assignments drawer */}
      <Drawer
        open={teamDrawerOpen}
        onClose={() => setTeamDrawerOpen(false)}
        title="Assign team members"
        description={`Select workspace members assigned to "${project.name}".`}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setTeamDrawerOpen(false)}
              disabled={mutatingState}
            >
              Cancel
            </Button>
            <Button type="submit" form="project-team-form" loading={mutatingState}>
              Save team
            </Button>
          </>
        }
      >
        <form id="project-team-form" onSubmit={handleTeamSave} className="space-y-2">
          {assignees.map((member) => (
            <Checkbox
              key={member.id}
              label={member.full_name}
              description={`${member.email} • ${member.role}`}
              checked={selectedTeamIds.includes(member.id)}
              onChange={() =>
                setSelectedTeamIds((prev) =>
                  prev.includes(member.id)
                    ? prev.filter((id) => id !== member.id)
                    : [...prev, member.id]
                )
              }
            />
          ))}
        </form>
      </Drawer>

      {/* Deactivate / Reactivate confirmation drawer */}
      <Drawer
        open={deactivateDrawerOpen}
        onClose={() => setDeactivateDrawerOpen(false)}
        title={isActive ? 'Deactivate project' : 'Reactivate project'}
        description={
          isActive
            ? `Archive "${project.name}" from active workspace projects.`
            : `Restore "${project.name}" to active workspace projects.`
        }
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setDeactivateDrawerOpen(false)}
              disabled={mutatingState}
            >
              Cancel
            </Button>
            <Button
              variant={isActive ? 'destructive' : 'primary'}
              loading={mutatingState}
              onClick={() => void handleDeactivateToggle()}
            >
              {isActive ? 'Deactivate project' : 'Reactivate project'}
            </Button>
          </>
        }
      >
        <p className="text-[14px] text-[var(--color-text-secondary)]">
          {isActive
            ? `Deactivating "${project.name}" hides it from active projects and dashboard summaries while keeping all files, links, team assignments, and activity intact.`
            : `Reactivating "${project.name}" restores it to active project views and dashboard summaries.`}
        </p>
      </Drawer>

      {/* Delete project confirmation drawer */}
      <Drawer
        open={deleteDrawerOpen}
        onClose={() => setDeleteDrawerOpen(false)}
        title="Delete project"
        description={`Are you sure you want to permanently delete "${project.name}"?`}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setDeleteDrawerOpen(false)}
              disabled={mutatingState}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              loading={mutatingState}
              onClick={() => void handleDelete()}
            >
              Delete project
            </Button>
          </>
        }
      >
        <p className="text-[14px] text-[var(--color-text-secondary)]">
          All project details, attachments, links, and activity logs for{' '}
          <strong>{project.client_name}</strong> will be permanently removed from this workspace.
        </p>
      </Drawer>
    </div>
  );
}
