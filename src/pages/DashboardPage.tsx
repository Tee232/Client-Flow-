import { AlertCircle, FolderKanban, Plus, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  DashboardSummaryCards,
  RecentProjectsCard,
  TeamOversightCard,
  UpcomingDeadlinesCard,
} from '../components/dashboard';
import { TeamMemberDashboard } from '../components/dashboard/TeamMemberDashboard';
import { CreateProjectModal } from '../components/projects';
import { Button, Card } from '../components/ui';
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
  const { canCreateProjects, isOwner, isMember } = usePermissions();
  const location = useLocation();
  const navigate = useNavigate();
  const accessDenied = (
    location.state as { accessDenied?: boolean } | null
  )?.accessDenied;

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

  const firstName = user?.full_name?.trim().split(/\s+/)[0] ?? 'there';
  const workspaceLabel = workspace?.name ?? 'your workspace';
  const workspaceLabelWithArticle =
    /^[aeiou]/i.test(workspaceLabel) && !workspaceLabel.toLowerCase().startsWith('your')
      ? `an ${workspaceLabel}`
      : `a ${workspaceLabel}`;
  const deadlineText = `${summary.upcomingDeadlinesCount} upcoming ${
    summary.upcomingDeadlinesCount === 1 ? 'deadline' : 'deadlines'
  }`;
  const supportingText =
    projects.length === 0
      ? `You're working in ${workspaceLabel}. Here are ${deadlineText}.`
      : `You're working in ${workspaceLabelWithArticle} workspace and have ${summary.activeProjects} active ${
          summary.activeProjects === 1 ? 'project' : 'projects'
        }. Here are ${deadlineText}.`;

  return (
    <div className="space-y-6">
      {accessDenied && (
        <div
          role="alert"
          className="rounded-[var(--radius-control)] border border-[var(--color-error)]/30 bg-[var(--color-error-bg)] px-4 py-3 text-[13px] text-[var(--color-error-text)]"
        >
          You do not have access to that page.
        </div>
      )}

      {!isMember && (
        <div className="border-b border-[var(--color-border)] pb-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <p className="font-[var(--font-heading)] text-[16px] font-medium tracking-tight text-[var(--color-text-secondary)] sm:text-[18px]">
                  Dashboard
                </p>
                {workspace?.name && (
                  <>
                    <span className="hidden h-1 w-1 rounded-full bg-[var(--color-border-strong)] sm:inline-block" aria-hidden="true" />
                    <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--color-text-muted)]">
                      {workspace.name}
                    </p>
                  </>
                )}
              </div>

              <h1 className="mt-2 font-[var(--font-heading)] text-[1.5rem] font-bold tracking-tight text-[var(--color-text-primary)]">
                Welcome back, {firstName} <span aria-hidden="true">👋</span>
              </h1>
              <p className="mt-2 max-w-3xl text-[14px] leading-6 text-[var(--color-text-secondary)] sm:text-[15px]">
                {supportingText}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 lg:pt-1">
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
            </div>
          </div>
        </div>
      )}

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
          {isMember ? (
            <TeamMemberDashboard
              projects={projects}
              memberUserId={user?.id ?? ''}
              memberName={user?.full_name ?? 'Team Member'}
              workspaceName={workspace?.name ?? 'ClientFlow Studio'}
            />
          ) : (
            <>
              <DashboardSummaryCards summary={summary} />

              <RecentProjectsCard
                projects={summary.recentProjects}
                canCreateProjects={canCreateProjects}
                onCreateProject={canCreateProjects ? () => setCreateOpen(true) : undefined}
              />

              {isOwner && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-stretch">
                  <UpcomingDeadlinesCard deadlines={summary.upcomingDeadlines.slice(0, 3)} />
                  <TeamOversightCard
                    members={members}
                    invitations={invitations}
                    projects={projects}
                  />
                </div>
              )}
            </>
          )}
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
