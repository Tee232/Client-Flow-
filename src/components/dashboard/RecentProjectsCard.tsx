import { ArrowRight, FolderKanban, Plus } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import type { Project } from '../../types';
import {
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

function formatDueDate(isoDate: string): string {
  if (!isoDate) return '—';
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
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
}

/**
 * Displays recently updated workspace projects with client context, status, progress, and due date.
 */
export function RecentProjectsCard({
  projects,
  canCreateProjects,
}: RecentProjectsCardProps) {
  const navigate = useNavigate();

  return (
    <Card className="xl:col-span-2">
      <CardHeader>
        <div>
          <CardTitle>Recent projects</CardTitle>
          <CardDescription>
            Latest project updates, completion progress, and assigned team members.
          </CardDescription>
        </div>
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--color-primary)] hover:underline"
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
                  onClick={() => navigate('/projects')}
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
                  <TableHead>Project</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Progress</TableHead>
                  <TableHead>Due date</TableHead>
                  <TableHead>Assignee</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {projects.map((project) => (
                  <TableRow key={project.id}>
                    <TableCell>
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

                    <TableCell>
                      <StatusBadge status={project.status} />
                    </TableCell>

                    <TableCell>
                      <div className="flex min-w-[110px] items-center gap-2.5">
                        <div
                          className="h-2 flex-1 overflow-hidden rounded-[var(--radius-pill)] bg-[var(--color-surface-secondary)]"
                          role="progressbar"
                          aria-valuenow={project.progress}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-label={`${project.name} progress`}
                        >
                          <div
                            className="h-full rounded-[var(--radius-pill)] bg-[var(--color-primary)] transition-[width] duration-200"
                            style={{ width: `${Math.min(100, Math.max(0, project.progress))}%` }}
                          />
                        </div>
                        <span className="w-9 text-right text-[12px] font-semibold text-[var(--color-text-secondary)]">
                          {project.progress}%
                        </span>
                      </div>
                    </TableCell>

                    <TableCell className="whitespace-nowrap text-[13px] text-[var(--color-text-secondary)]">
                      {formatDueDate(project.due_date)}
                    </TableCell>

                    <TableCell>
                      {project.assignee_name ? (
                        <div className="flex items-center gap-2">
                          <span
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary-subtle)] text-[11px] font-bold text-[var(--color-primary)]"
                            aria-hidden="true"
                          >
                            {getInitials(project.assignee_name)}
                          </span>
                          <span className="truncate text-[13px] text-[var(--color-text-primary)]">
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
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </CardContent>
    </Card>
  );
}
