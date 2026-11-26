import { Link } from 'react-router-dom';
import { isProjectOverdue } from '../../services/projectService';
import type { Project } from '../../types';
import {
  StatusBadge,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from '../ui';

export function formatProjectDate(isoDate: string): string {
  if (!isoDate) return '—';
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function getAssigneeInitials(name: string | null | undefined): string {
  if (!name) return '—';
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

/**
 * Displays workspace projects in a structured, responsive table view.
 */
export function ProjectListView({ projects }: { projects: Project[] }) {
  return (
    <TableContainer>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Project</TableHead>
            <TableHead>Client</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Progress</TableHead>
            <TableHead>Due date</TableHead>
            <TableHead>Assigned member</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {projects.map((project) => {
            const overdue = isProjectOverdue(project);
            return (
              <TableRow key={project.id}>
                <TableCell>
                  <Link
                    to={`/projects/${project.id}`}
                    className="font-semibold text-[var(--color-text-primary)] hover:text-[var(--color-primary)] hover:underline"
                  >
                    {project.name}
                  </Link>
                </TableCell>

                <TableCell className="text-[var(--color-text-secondary)]">
                  {project.client_name}
                </TableCell>

                <TableCell>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <StatusBadge status={project.status} />
                    {overdue && <StatusBadge status="Overdue" />}
                  </div>
                </TableCell>

                <TableCell>
                  <div className="flex min-w-[120px] items-center gap-2.5">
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
                  {formatProjectDate(project.due_date)}
                </TableCell>

                <TableCell>
                  {project.assignee_name ? (
                    <div className="flex items-center gap-2">
                      <span
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary-subtle)] text-[11px] font-bold text-[var(--color-primary)]"
                        aria-hidden="true"
                      >
                        {getAssigneeInitials(project.assignee_name)}
                      </span>
                      <span className="truncate text-[13px]">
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
  );
}
