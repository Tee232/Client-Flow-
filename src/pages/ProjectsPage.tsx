import {
  AlertCircle,
  Columns3,
  FolderKanban,
  LayoutList,
  Plus,
  RefreshCw,
  Search,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageHeader } from '../components/layout';
import {
  ProjectBoardView,
  ProjectFormDrawer,
  ProjectListView,
} from '../components/projects';
import {
  Button,
  Drawer,
  EmptyState,
  Input,
  LoadingState,
  Select,
  useToast,
} from '../components/ui';
import { usePermissions } from '../hooks/usePermissions';
import { useWorkspace } from '../hooks/useWorkspace';
import {
  ProjectError,
  deactivateProject,
  isProjectOverdue,
  listWorkspaceAssignees,
  listWorkspaceProjects,
  reactivateProject,
  updateProject,
  type WorkspaceAssignee,
} from '../services/projectService';
import type { Project, ProjectStatus } from '../types';

type ViewMode = 'list' | 'board';
type DueDateFilter = 'all' | 'overdue' | 'next_7' | 'next_14' | 'next_30';
type VisibilityFilter = 'active' | 'deactivated' | 'all';

const STATUS_FILTER_OPTIONS = [
  { value: 'all', label: 'All statuses' },
  { value: 'Not started', label: 'Not started' },
  { value: 'In progress', label: 'In progress' },
  { value: 'In review', label: 'In review' },
  { value: 'Completed', label: 'Completed' },
  { value: 'On hold', label: 'On hold' },
];

const DUE_DATE_FILTER_OPTIONS = [
  { value: 'all', label: 'All due dates' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'next_7', label: 'Due within 7 days' },
  { value: 'next_14', label: 'Due within 14 days' },
  { value: 'next_30', label: 'Due within 30 days' },
];

const VISIBILITY_FILTER_OPTIONS = [
  { value: 'active', label: 'Active projects' },
  { value: 'deactivated', label: 'Deactivated' },
  { value: 'all', label: 'All projects' },
];

/**
 * Projects overview screen supporting search, multi-criteria filtering (status, member,
 * due date, active/deactivated), synchronized List/Board views, and right-side slide-in
 * drawers for Workspace Owner actions.
 */
export function ProjectsPage() {
  const { workspace, user, role, isLoading: workspaceLoading } = useWorkspace();
  const { canCreateProjects, isOwner, isMember } = usePermissions();
  const { pushToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [projects, setProjects] = useState<Project[]>([]);
  const [assignees, setAssignees] = useState<WorkspaceAssignee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const initialStatusParam = searchParams.get('status');
  const validStatuses: ProjectStatus[] = [
    'Not started',
    'In progress',
    'In review',
    'Completed',
    'On hold',
  ];
  const resolvedInitialStatus: 'all' | ProjectStatus =
    initialStatusParam && validStatuses.includes(initialStatusParam as ProjectStatus)
      ? (initialStatusParam as ProjectStatus)
      : 'all';

  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [searchQuery, setSearchQuery] = useState(() => searchParams.get('q') ?? '');
  const [statusFilter, setStatusFilter] = useState<'all' | ProjectStatus>(resolvedInitialStatus);
  const [memberFilter, setMemberFilter] = useState<string>('all');
  const [dueDateFilter, setDueDateFilter] = useState<DueDateFilter>('all');
  const [visibilityFilter, setVisibilityFilter] = useState<VisibilityFilter>('active');

  const [createOpen, setCreateOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [confirmDeactivate, setConfirmDeactivate] = useState<Project | null>(null);
  const [mutating, setMutating] = useState(false);

  useEffect(() => {
    const statusParam = searchParams.get('status');
    if (statusParam && validStatuses.includes(statusParam as ProjectStatus)) {
      setStatusFilter(statusParam as ProjectStatus);
    }
    const queryParam = searchParams.get('q');
    if (queryParam !== null) {
      setSearchQuery(queryParam);
    }
    if (searchParams.get('create') === 'true' && canCreateProjects) {
      setCreateOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('create');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams, canCreateProjects]);

  const loadProjects = useCallback(async () => {
    if (workspaceLoading) return;
    if (!workspace?.id) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const [projectRows, memberRows] = await Promise.all([
        listWorkspaceProjects(workspace.id),
        listWorkspaceAssignees(workspace.id),
      ]);
      setProjects(projectRows);
      setAssignees(memberRows);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load workspace projects.'
      );
    } finally {
      setLoading(false);
    }
  }, [workspace?.id, workspaceLoading]);

  useEffect(() => {
    void loadProjects();
  }, [loadProjects]);

  const memberFilterOptions = useMemo(
    () => [
      { value: 'all', label: 'All team members' },
      { value: 'unassigned', label: 'Unassigned' },
      ...assignees.map((member) => ({
        value: member.id,
        label: member.full_name,
      })),
    ],
    [assignees]
  );

  const assignedProjects = useMemo(
    () => isMember
      ? projects.filter((project) =>
          project.assigned_members.some((member) => member.user_id === user?.id) ||
          project.assigned_to === user?.id
        )
      : projects,
    [projects, isMember, user?.id]
  );

  const filteredProjects = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return assignedProjects.filter((project) => {
      const isActive = project.is_active !== false;
      if (visibilityFilter === 'active' && !isActive) return false;
      if (visibilityFilter === 'deactivated' && isActive) return false;

      if (statusFilter !== 'all' && project.status !== statusFilter) return false;

      if (memberFilter === 'unassigned') {
        if (project.assigned_members.length > 0 || project.assigned_to) return false;
      } else if (memberFilter !== 'all') {
        const hasMember =
          project.assigned_to === memberFilter ||
          project.assigned_members.some((m) => m.user_id === memberFilter);
        if (!hasMember) return false;
      }

      if (dueDateFilter !== 'all') {
        if (!project.due_date) return false;
        if (dueDateFilter === 'overdue') {
          if (!isProjectOverdue(project, today)) return false;
        } else {
          if (project.status === 'Completed') return false;
          const daysLimit =
            dueDateFilter === 'next_7' ? 7 : dueDateFilter === 'next_14' ? 14 : 30;
          const windowEnd = new Date(today);
          windowEnd.setDate(windowEnd.getDate() + daysLimit);
          const due = new Date(`${project.due_date}T00:00:00`);
          if (due < today || due > windowEnd) return false;
        }
      }

      const matchesQuery =
        !query ||
        project.name.toLowerCase().includes(query) ||
        project.client_name.toLowerCase().includes(query);

      return matchesQuery;
    });
  }, [assignedProjects, searchQuery, statusFilter, memberFilter, dueDateFilter, visibilityFilter]);

  const hasFilters =
    Boolean(searchQuery.trim()) ||
    statusFilter !== 'all' ||
    memberFilter !== 'all' ||
    dueDateFilter !== 'all' ||
    visibilityFilter !== 'active';

  const clearAllFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setMemberFilter('all');
    setDueDateFilter('all');
    setVisibilityFilter('active');
  };

  const handleBoardStatusChange = async (project: Project, newStatus: ProjectStatus) => {
    if (!workspace?.id || !user?.id || !role) return;
    try {
      const updated = await updateProject({
        workspaceId: workspace.id,
        projectId: project.id,
        actorUserId: user.id,
        actorRole: role,
        actorName: user.full_name,
        status: newStatus,
      });
      setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      pushToast({
        title: 'Status updated',
        description: `${updated.name} moved to ${newStatus}.`,
        variant: 'success',
      });
    } catch (err) {
      pushToast({
        title: 'Unable to update status',
        description: err instanceof ProjectError ? err.message : 'Please try again.',
        variant: 'error',
      });
    }
  };

  const handleConfirmDeactivate = async () => {
    if (!confirmDeactivate || !workspace?.id || !user?.id || !role) return;
    setMutating(true);
    try {
      const updated = await deactivateProject({
        workspaceId: workspace.id,
        projectId: confirmDeactivate.id,
        actorUserId: user.id,
        actorRole: role,
        actorName: user.full_name,
      });
      setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      pushToast({
        title: 'Project deactivated',
        description: `${updated.name} has been archived from active projects.`,
        variant: 'info',
      });
      setConfirmDeactivate(null);
    } catch (err) {
      pushToast({
        title: 'Unable to deactivate project',
        description: err instanceof ProjectError ? err.message : 'Please try again.',
        variant: 'error',
      });
    } finally {
      setMutating(false);
    }
  };

  const handleReactivate = async (project: Project) => {
    if (!workspace?.id || !user?.id || !role) return;
    try {
      const updated = await reactivateProject({
        workspaceId: workspace.id,
        projectId: project.id,
        actorUserId: user.id,
        actorRole: role,
        actorName: user.full_name,
      });
      setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      pushToast({
        title: 'Project reactivated',
        description: `${updated.name} is active again.`,
        variant: 'success',
      });
    } catch (err) {
      pushToast({
        title: 'Unable to reactivate project',
        description: err instanceof ProjectError ? err.message : 'Please try again.',
        variant: 'error',
      });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={isMember ? 'My Projects' : 'Projects'}
        description={isMember
          ? 'Review the projects you are assigned to and follow shared progress.'
          : 'Track client projects, progress, deadlines, and assigned team members.'}
        actions={
          canCreateProjects ? (
            <Button
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => setCreateOpen(true)}
            >
              Create project
            </Button>
          ) : undefined
        }
      />

      {/* Search, multi-filters & List/Board view switcher */}
      <div className="space-y-3 rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-text-muted)]">
            Search &amp; filters
          </p>

          <div
            role="group"
            aria-label="Project view mode"
            className="inline-flex h-[44px] items-center gap-1 self-start rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] p-1 sm:self-end"
          >
            <button
              type="button"
              aria-pressed={viewMode === 'list'}
              onClick={() => setViewMode('list')}
              className={`inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-xs)] px-3 text-[13px] font-semibold transition-colors duration-150 cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-[var(--color-surface)] text-[var(--color-text-primary)] shadow-[var(--shadow-sm)]'
                  : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              <LayoutList className="h-4 w-4" aria-hidden="true" />
              <span>List</span>
            </button>
            <button
              type="button"
              aria-pressed={viewMode === 'board'}
              onClick={() => setViewMode('board')}
              className={`inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-xs)] px-3 text-[13px] font-semibold transition-colors duration-150 cursor-pointer ${
                viewMode === 'board'
                  ? 'bg-[var(--color-surface)] text-[var(--color-text-primary)] shadow-[var(--shadow-sm)]'
                  : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              <Columns3 className="h-4 w-4" aria-hidden="true" />
              <span>Board</span>
            </button>
          </div>
        </div>

        <div className={`grid grid-cols-1 gap-3 sm:grid-cols-2 ${isOwner ? 'xl:grid-cols-5' : isMember ? 'xl:grid-cols-3' : 'xl:grid-cols-4'}`}>
          <div className="min-w-0">
            <Input
              label="Search projects"
              placeholder="Project or client..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="min-w-0">
            <Select
              label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | ProjectStatus)}
              options={STATUS_FILTER_OPTIONS}
            />
          </div>
          {!isMember && (
            <div className="min-w-0">
              <Select
                label="Filter by member"
                value={memberFilter}
                onChange={(e) => setMemberFilter(e.target.value)}
                options={memberFilterOptions}
              />
            </div>
          )}
          <div className="min-w-0">
            <Select
              label="Filter by date"
              value={dueDateFilter}
              onChange={(e) => setDueDateFilter(e.target.value as DueDateFilter)}
              options={DUE_DATE_FILTER_OPTIONS}
            />
          </div>
          {isOwner && (
            <div className="min-w-0">
              <Select
                label="Visibility"
                value={visibilityFilter}
                onChange={(e) => setVisibilityFilter(e.target.value as VisibilityFilter)}
                options={VISIBILITY_FILTER_OPTIONS}
              />
            </div>
          )}
        </div>
      </div>

      {loading || workspaceLoading ? (
        <LoadingState label="Loading workspace projects..." />
      ) : error ? (
        <div
          role="alert"
          className="flex flex-col items-start justify-between gap-4 rounded-[var(--radius-card)] border border-[var(--color-error)]/30 bg-[var(--color-error-bg)] p-5 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3 text-[14px] text-[var(--color-error-text)]">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">Unable to load projects</p>
              <p className="mt-0.5">{error}</p>
            </div>
          </div>
          <Button
            variant="outline"
            leftIcon={<RefreshCw className="h-4 w-4" />}
            onClick={() => void loadProjects()}
          >
            Retry
          </Button>
        </div>
      ) : filteredProjects.length === 0 ? (
        hasFilters ? (
          <EmptyState
            icon={<Search className="h-5 w-5" />}
            title="No matching projects"
            description={isMember
              ? 'Adjust your search or filters to view projects assigned to you.'
              : 'Adjust your search query or filters to view workspace projects.'}
            action={
              <Button variant="outline" onClick={clearAllFilters}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={<FolderKanban className="h-5 w-5" />}
            title={isMember ? 'No projects assigned yet' : 'No workspace projects yet'}
            description={
              isMember
                ? 'Projects assigned to you by your Workspace Owner will appear here.'
                : canCreateProjects
                ? 'Create your first client project to start tracking deliverables and deadlines.'
                : 'Projects created by your Workspace Owner will appear here.'
            }
            action={
              canCreateProjects ? (
                <Button
                  leftIcon={<Plus className="h-4 w-4" />}
                  onClick={() => setCreateOpen(true)}
                >
                  Create project
                </Button>
              ) : undefined
            }
          />
        )
      ) : viewMode === 'list' ? (
        <ProjectListView
          projects={filteredProjects}
          isOwner={isOwner}
          onEdit={(project) => setEditingProject(project)}
          onDeactivate={(project) => setConfirmDeactivate(project)}
          onReactivate={(project) => void handleReactivate(project)}
        />
      ) : (
        <ProjectBoardView
          projects={filteredProjects}
          isOwner={isOwner}
          onStatusChange={(project, nextStatus) => void handleBoardStatusChange(project, nextStatus)}
        />
      )}

      {/* Create project slide-in drawer */}
      {workspace?.id && role && canCreateProjects && (
        <ProjectFormDrawer
          open={createOpen}
          onClose={() => setCreateOpen(false)}
          mode="create"
          workspaceId={workspace.id}
          actorUserId={user?.id}
          actorRole={role}
          actorName={user?.full_name}
          assignees={assignees}
          onSaved={(created) => {
            setProjects((prev) => [created, ...prev]);
            setCreateOpen(false);
            pushToast({
              title: 'Project created',
              description: `${created.name} is now in your workspace.`,
              variant: 'success',
            });
          }}
        />
      )}

      {/* Edit project slide-in drawer */}
      {workspace?.id && role && isOwner && (
        <ProjectFormDrawer
          open={Boolean(editingProject)}
          onClose={() => setEditingProject(null)}
          mode="edit"
          project={editingProject}
          workspaceId={workspace.id}
          actorUserId={user?.id}
          actorRole={role}
          actorName={user?.full_name}
          assignees={assignees}
          onSaved={(updated) => {
            setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
            setEditingProject(null);
            pushToast({
              title: 'Project updated',
              description: `${updated.name} changes have been saved.`,
              variant: 'success',
            });
          }}
        />
      )}

      {/* Deactivate project confirmation drawer */}
      <Drawer
        open={Boolean(confirmDeactivate)}
        onClose={() => setConfirmDeactivate(null)}
        title="Deactivate project"
        description={
          confirmDeactivate
            ? `Archive "${confirmDeactivate.name}" from active workspace views.`
            : undefined
        }
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setConfirmDeactivate(null)}
              disabled={mutating}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              loading={mutating}
              onClick={() => void handleConfirmDeactivate()}
            >
              Deactivate project
            </Button>
          </>
        }
      >
        {confirmDeactivate && (
          <div className="space-y-3 text-[14px] text-[var(--color-text-secondary)]">
            <p>
              Deactivating <strong>{confirmDeactivate.name}</strong> removes it from the default
              active projects list, Kanban board, and dashboard metrics.
            </p>
            <p>
              All files, links, team assignments, and activity history are preserved. You can filter
              by <strong>Deactivated</strong> and reactivate this project at any time.
            </p>
          </div>
        )}
      </Drawer>
    </div>
  );
}
