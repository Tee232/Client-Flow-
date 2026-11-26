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
  CreateProjectModal,
  ProjectBoardView,
  ProjectListView,
} from '../components/projects';
import {
  Button,
  EmptyState,
  Input,
  LoadingState,
  Select,
  useToast,
} from '../components/ui';
import { usePermissions } from '../hooks/usePermissions';
import { useWorkspace } from '../hooks/useWorkspace';
import {
  listWorkspaceAssignees,
  listWorkspaceProjects,
  type WorkspaceAssignee,
} from '../services/projectService';
import type { Project, ProjectStatus } from '../types';

type ViewMode = 'list' | 'board';

const STATUS_FILTER_OPTIONS = [
  { value: 'all', label: 'All statuses' },
  { value: 'Not started', label: 'Not started' },
  { value: 'In progress', label: 'In progress' },
  { value: 'In review', label: 'In review' },
  { value: 'Completed', label: 'Completed' },
  { value: 'On hold', label: 'On hold' },
];

/**
 * Projects overview screen supporting search, status filtering, List/Board views,
 * and Owner-only project creation.
 */
export function ProjectsPage() {
  const { workspace, role, isLoading: workspaceLoading } = useWorkspace();
  const { canCreateProjects } = usePermissions();
  const { pushToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [projects, setProjects] = useState<Project[]>([]);
  const [assignees, setAssignees] = useState<WorkspaceAssignee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ProjectStatus>('all');
  const [createOpen, setCreateOpen] = useState(false);

  useEffect(() => {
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

  const filteredProjects = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return projects.filter((project) => {
      const matchesStatus = statusFilter === 'all' || project.status === statusFilter;
      const matchesQuery =
        !query ||
        project.name.toLowerCase().includes(query) ||
        project.client_name.toLowerCase().includes(query);
      return matchesStatus && matchesQuery;
    });
  }, [projects, searchQuery, statusFilter]);

  const hasFilters = Boolean(searchQuery.trim()) || statusFilter !== 'all';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Projects"
        description="Track client projects, progress, deadlines, and assigned team members."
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

      {/* Search, filter & List/Board view switcher */}
      <div className="flex flex-col gap-3 rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 lg:max-w-2xl">
          <div className="relative">
            <Input
              label="Search projects"
              placeholder="Search by project or client..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Select
            label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | ProjectStatus)}
            options={STATUS_FILTER_OPTIONS}
          />
        </div>

        <div
          role="group"
          aria-label="Project view mode"
          className="inline-flex h-[44px] items-center gap-1 self-start rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] p-1 lg:self-end"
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
            description="Adjust your search query or status filter to view workspace projects."
            action={
              <Button
                variant="outline"
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('all');
                }}
              >
                Clear filters
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={<FolderKanban className="h-5 w-5" />}
            title="No workspace projects yet"
            description={
              canCreateProjects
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
        <ProjectListView projects={filteredProjects} />
      ) : (
        <ProjectBoardView projects={filteredProjects} />
      )}

      {workspace?.id && role && canCreateProjects && (
        <CreateProjectModal
          open={createOpen}
          onClose={() => setCreateOpen(false)}
          workspaceId={workspace.id}
          actorRole={role}
          assignees={assignees}
          onCreated={(created) => {
            setProjects((prev) => [created, ...prev]);
            setCreateOpen(false);
            pushToast({
              title: 'Project created',
              description: `${created.name} has been added to ${workspace.name}.`,
              variant: 'success',
            });
          }}
        />
      )}
    </div>
  );
}
