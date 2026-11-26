import { ArrowRight, FolderKanban, Plus } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { isProjectOverdue } from '../../services/projectService';
import type { Project } from '../../types';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  StatusBadge,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from '../ui';

function formatDueDate(isoDate: string): { label: string; hint: string | null } {
  if (!isoDate) return { label: '—', hint: null };
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return { label: isoDate, hint: null };

  const currentYear = new Date().getFullYear();
  const label = parsed.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    ...(parsed.getFullYear() !== currentYear ? { year: 'numeric' } : {}),
  });

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.round((parsed.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  let hint: string | null = null;
  if (diffDays === 0) hint = 'Due today';
  else if (diffDays === 1) hint = 'Tomorrow';
  else if (diffDays > 1 && diffDays <= 14) hint = `In ${diffDays}d`;

  return { label, hint };
}

function getInitials(name: string | null | undefined): string {
  if (!name) return '—';
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export interface RecentProjectsCardProps {
  projects: Project[];
  canCreateProjects: boolean;
  onCreateProject?: () => void;
}

/**
 * Displays recently updated workspace projects with client context, status, progress,
 * due date, and assigned team member.
 */
export function RecentProjectsCard({
  projects,
  canCreateProjects,
  onCreateProject,
}: RecentProjectsCardProps) {
  const navigate = useNavigate();

  return (
    <Card className="xl:col-span-2">
      <CardHeader>
        <div className="flex flex-wrap items-center gap-2.5">
          <div>
            <div className="flex items-center gap-2">
              <CardTitle>Recent projects</CardTitle>
              {projects.length > 0 && (
                <Badge tone="neutral">{projects.length} recent</Badge>
              )}
            </div>
            <CardDescription>
              Latest client deliverables, progress tracking, and team ownership.
            </CardDescription>
          </div>
        </div>
        <Link
          to="/projects"
          className="inline-flex min-h-[36px] items-center gap-1.5 text-[13px] font-semibold text-[var(--color-primary)] hover:underline whitespace-nowrap"
        >
          <span>View all projects</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </CardHeader>

      <CardContent>
        {projects.length === 0 ? (
          <EmptyState
            icon={<FolderKanban className="h-5 w-5" />}
            title="No workspace projects yet"
            description={
              canCreateProjects
                ? 'Create your first client project to start tracking progress and deadlines.'
                : 'Projects created by your Workspace Owner will appear here.'
            }
            action={
              canCreateProjects ? (
                <Button
                  leftIcon={<Plus className="h-4 w-4" />}
                  onClick={() =>
                    onCreateProject ? onCreateProject() : navigate('/projects?create=true')
                  }
                >
                  Create project
                </Button>
              ) : undefined
            }
          />
        ) : (
          <TableContainer>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="px-2.5">Project</TableHead>
                  <TableHead className="px-2.5">Status</TableHead>
                  <TableHead className="px-2.5">Progress</TableHead>
                  <TableHead className="px-2.5 whitespace-nowrap">Due</TableHead>
                  <TableHead className="px-2.5 whitespace-nowrap">Assignee</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {projects.map((project) => {
                  const overdue = isProjectOverdue(project);
                  const due = formatDueDate(project.due_date);
                  const progressBarColor =
                    project.progress >= 100
                      ? 'bg-[var(--color-success)]'
                      : 'bg-[var(--color-primary)]';

                  return (
                    <TableRow
                      key={project.id}
                      className="transition-colors hover:bg-[var(--color-surface-secondary)]/55"
                    >
                      <TableCell className="px-2.5">
                        <Link
                          to={`/projects/${project.id}`}
                          className="font-semibold text-[var(--color-text-primary)] hover:text-[var(--color-primary)] hover:underline"
                        >
                          {project.name}
                        </Link>
                        <p className="text-[12px] text-[var(--color-text-secondary)]">
                          {project.client_name}
                        </p>
                      </TableCell>

                      <TableCell className="px-2.5 whitespace-nowrap">
                        <div className="flex flex-wrap items-center gap-1">
                          <StatusBadge status={project.status} />
                          {overdue && <StatusBadge status="Overdue" />}
                        </div>
                      </TableCell>

                      <TableCell className="px-2.5">
                        <div className="flex min-w-[78px] items-center gap-1.5">
                          <div
                            className="h-2 flex-1 overflow-hidden rounded-[var(--radius-pill)] bg-[var(--color-surface-secondary)]"
                            role="progressbar"
                            aria-valuenow={project.progress}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-label={`${project.name} progress`}
                          >
                            <div
                              className={`h-full rounded-[var(--radius-pill)] transition-[width] duration-200 ${progressBarColor}`}
                              style={{
                                width: `${Math.min(100, Math.max(0, project.progress))}%`,
                              }}
                            />
                          </div>
                          <span className="w-8 text-right text-[12px] font-semibold tabular-nums text-[var(--color-text-secondary)]">
                            {project.progress}%
                          </span>
                        </div>
                      </TableCell>

                      <TableCell className="px-2.5 whitespace-nowrap">
                        <p className="text-[13px] font-medium text-[var(--color-text-primary)]">
                          {due.label}
                        </p>
                        {due.hint && project.status !== 'Completed' && (
                          <p className="text-[11px] font-semibold text-[var(--color-warning-text)]">
                            {due.hint}
                          </p>
                        )}
                      </TableCell>

                      <TableCell className="px-2.5 whitespace-nowrap">
                        {project.assignee_name ? (
                          <div className="flex items-center gap-1.5">
                            <span
                              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary-subtle)] text-[10px] font-bold text-[var(--color-primary)]"
                              aria-hidden="true"
                            >
                              {getInitials(project.assignee_name)}
                            </span>
                            <span className="text-[13px] text-[var(--color-text-primary)]">
                              {project.assignee_name}
                            </span>
                          </div>
                        ) : (
                          <span className="text-[13px] text-[var(--color-text-muted)]">
                            Unassigned
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </CardContent>
    </Card>
  );
}
