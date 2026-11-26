import { AlertCircle, FolderKanban, Plus, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  DashboardSummaryCards,
  RecentProjectsCard,
  UpcomingDeadlinesCard,
} from '../components/dashboard';
import { PageHeader } from '../components/layout';
import { Button, LoadingState } from '../components/ui';
import { usePermissions } from '../hooks/usePermissions';
import { useWorkspace } from '../hooks/useWorkspace';
import { computeDashboardSummary, listWorkspaceProjects } from '../services/projectService';
import type { Project } from '../types';

/**
 * Main workspace dashboard displaying live project summaries, recent projects,
 * and upcoming deadlines scoped to the authenticated user's workspace and role.
 */
export function DashboardPage() {
  const { workspace, user, isLoading: workspaceLoading } = useWorkspace();
  const { canCreateProjects } = usePermissions();
  const navigate = useNavigate();

  const [projects, setProjects] = useState<Project[]>([]);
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
      const data = await listWorkspaceProjects(workspace.id);
      setProjects(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load workspace dashboard data.'
      );
    } finally {
      setLoading(false);
    }
  }, [workspace?.id, workspaceLoading]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const summary = useMemo(() => computeDashboardSummary(projects), [projects]);

  const firstName = user?.full_name?.split(' ')[0] ?? 'there';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description={`Welcome back, ${firstName}. Here is the overview for ${workspace?.name ?? 'your workspace'}.`}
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
                onClick={() => navigate('/projects?create=true')}
              >
                Create project
              </Button>
            )}
          </>
        }
      />

      {loading || workspaceLoading ? (
        <LoadingState label="Loading workspace overview..." />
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
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            <RecentProjectsCard
              projects={summary.recentProjects}
              canCreateProjects={canCreateProjects}
            />
            <UpcomingDeadlinesCard deadlines={summary.upcomingDeadlines} />
          </div>
        </>
      )}
    </div>
  );
}
