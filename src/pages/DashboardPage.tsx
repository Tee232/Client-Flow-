import { AlertCircle, FolderKanban, Plus, RefreshCw, ShieldCheck } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  DashboardSummaryCards,
  RecentProjectsCard,
  TeamOversightCard,
  UpcomingDeadlinesCard,
} from '../components/dashboard';
import { PageHeader } from '../components/layout';
import { CreateProjectModal } from '../components/projects';
import { Badge, Button, Card } from '../components/ui';
import { usePermissions } from '../hooks/usePermissions';
import { useWorkspace } from '../hooks/useWorkspace';
import { listWorkspaceInvitations } from '../services/invitationService';
import {
  computeDashboardSummary,
  listWorkspaceAssignees,
  listWorkspaceProjects,
  type WorkspaceAssignee,
} from '../services/projectService';
import { listWorkspaceMembers } from '../services/teamService';
import type { Invitation, Project, WorkspaceMember } from '../types';

function DashboardSkeleton() {
  return (
    <div role="status" aria-live="polite" className="space-y-6">
      <span className="sr-only">Loading workspace overview...</span>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((idx) => (
          <Card key={idx} className="p-5">
            <div className="flex items-start justify-between">
              <div className="space-y-2.5">
                <div className="h-3.5 w-24 animate-pulse rounded bg-[var(--color-surface-secondary)]" />
                <div className="h-8 w-14 animate-pulse rounded bg-[var(--color-surface-secondary)]" />
              </div>
              <div className="h-10 w-10 animate-pulse rounded-[var(--radius-control)] bg-[var(--color-surface-secondary)]" />
            </div>
            <div className="mt-4 h-3 w-36 animate-pulse rounded bg-[var(--color-surface-secondary)]" />
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="p-6 xl:col-span-2">
          <div className="h-5 w-40 animate-pulse rounded bg-[var(--color-surface-secondary)]" />
          <div className="mt-4 space-y-3">
            {[1, 2, 3].map((row) => (
              <div
                key={row}
                className="h-12 w-full animate-pulse rounded-[var(--radius-control)] bg-[var(--color-surface-secondary)]"
              />
            ))}
          </div>
        </Card>
        <Card className="p-6">
          <div className="h-5 w-36 animate-pulse rounded bg-[var(--color-surface-secondary)]" />
          <div className="mt-4 space-y-3">
            {[1, 2].map((row) => (
              <div
                key={row}
                className="h-14 w-full animate-pulse rounded-[var(--radius-control)] bg-[var(--color-surface-secondary)]"
              />
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

/**
 * Workspace Dashboard presenting executive project summaries, recent client workstreams,
 * upcoming deadlines, and Owner-exclusive team & project controls.
 */
export function DashboardPage() {
  const { workspace, user, role, isLoading: workspaceLoading } = useWorkspace();
  const { canCreateProjects, isOwner } = usePermissions();
  const navigate = useNavigate();

  const [projects, setProjects] = useState<Project[]>([]);
  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [assignees, setAssignees] = useState<WorkspaceAssignee[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    if (workspaceLoading) {
      return;
    }

    if (!workspace?.id) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const projectData = await listWorkspaceProjects(workspace.id);
      setProjects(projectData);

      if (role === 'Owner') {
        const [memberRows, inviteRows, assigneeRows] = await Promise.all([
          listWorkspaceMembers(workspace.id).catch(() => []),
          listWorkspaceInvitations(workspace.id, 'Owner').catch(() => []),
          listWorkspaceAssignees(workspace.id).catch(() => []),
        ]);
        setMembers(memberRows);
        setInvitations(inviteRows);
        setAssignees(assigneeRows);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load workspace dashboard data.'
      );
    } finally {
      setLoading(false);
    }
  }, [workspace?.id, workspaceLoading, role]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const summary = useMemo(() => computeDashboardSummary(projects), [projects]);

  const firstName = user?.full_name?.split(' ')[0] ?? 'there';

  const statusTicker =
    projects.length === 0
      ? `Welcome back, ${firstName}. Overview for ${workspace?.name ?? 'your workspace'}.`
      : `Welcome back, ${firstName}. ${workspace?.name ?? 'Your workspace'} has ${
          summary.activeProjects
        } active ${summary.activeProjects === 1 ? 'project' : 'projects'} and ${
          summary.upcomingDeadlinesCount
        } upcoming ${summary.upcomingDeadlinesCount === 1 ? 'deadline' : 'deadlines'}.`;

  return (
    <div className="space-y-6">
      <div>
        {isOwner && (
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Badge tone="primary" icon={<ShieldCheck className="h-3.5 w-3.5" />}>
              Workspace Owner
            </Badge>
            {workspace?.name && (
              <span className="text-[12px] font-semibold text-[var(--color-text-muted)]">
                {workspace.name}
              </span>
            )}
          </div>
        )}

        <PageHeader
          title="Dashboard"
          description={statusTicker}
          actions={
            <>
              <Button
                variant="outline"
                leftIcon={<FolderKanban className="h-4 w-4" />}
                onClick={() => navigate('/projects')}
              >
                View projects
              </Button>
              {canCreateProjects && (
                <Button
                  leftIcon={<Plus className="h-4 w-4" />}
                  onClick={() => setCreateOpen(true)}
                >
                  Create project
                </Button>
              )}
            </>
          }
        />
      </div>

      {loading || workspaceLoading ? (
        <DashboardSkeleton />
      ) : error ? (
        <div
          role="alert"
          className="flex flex-col items-start justify-between gap-4 rounded-[var(--radius-card)] border border-[var(--color-error)]/30 bg-[var(--color-error-bg)] p-5 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3 text-[14px] text-[var(--color-error-text)]">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">Unable to load dashboard</p>
              <p className="mt-0.5">{error}</p>
            </div>
          </div>
          <Button
            variant="outline"
            leftIcon={<RefreshCw className="h-4 w-4" />}
            onClick={() => void loadDashboard()}
          >
            Retry
          </Button>
        </div>
      ) : (
        <>
          <DashboardSummaryCards summary={summary} />

          <RecentProjectsCard
            projects={summary.recentProjects}
            canCreateProjects={canCreateProjects}
            onCreateProject={canCreateProjects ? () => setCreateOpen(true) : undefined}
          />

          <div
            className={
              isOwner ? 'grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-stretch' : 'w-full'
            }
          >
            <UpcomingDeadlinesCard deadlines={summary.upcomingDeadlines.slice(0, 3)} />

            {isOwner && (
              <TeamOversightCard
                members={members}
                invitations={invitations}
                projects={projects}
              />
            )}
          </div>
        </>
      )}

      {workspace?.id && canCreateProjects && (
        <CreateProjectModal
          open={createOpen}
          onClose={() => setCreateOpen(false)}
          workspaceId={workspace.id}
          actorRole={role ?? 'Owner'}
          assignees={assignees}
          onCreated={(created) => {
            setProjects((prev) => [created, ...prev]);
          }}
        />
      )}
    </div>
  );
}
