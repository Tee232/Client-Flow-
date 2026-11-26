import { Calendar } from 'lucide-react';
import { Link } from 'react-router-dom';
import { isProjectOverdue } from '../../services/projectService';
import type { Project, ProjectStatus } from '../../types';
import { Card, StatusBadge } from '../ui';
import { formatProjectDate, getAssigneeInitials } from './ProjectListView';

const BOARD_STATUSES: ProjectStatus[] = [
  'Not started',
  'In progress',
  'In review',
  'Completed',
  'On hold',
];

/**
 * Displays workspace projects grouped by status columns in a horizontal board view.
 */
export function ProjectBoardView({ projects }: { projects: Project[] }) {
  return (
    <div
      className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5"
      aria-label="Project board view"
    >
      {BOARD_STATUSES.map((status) => {
        const columnProjects = projects.filter((p) => p.status === status);

        return (
          <section
            key={status}
            aria-label={`${status} column`}
            className="flex flex-col rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/65 p-3"
          >
            <div className="mb-3 flex items-center justify-between gap-2 px-1">
              <StatusBadge status={status} />
              <span className="text-[12px] font-semibold text-[var(--color-text-muted)]">
                {columnProjects.length}
              </span>
            </div>

            <div className="flex flex-col gap-3">
              {columnProjects.length === 0 ? (
                <div className="rounded-[var(--radius-control)] border border-dashed border-[var(--color-border)] p-4 text-center text-[12px] text-[var(--color-text-muted)]">
                  No projects
                </div>
              ) : (
                columnProjects.map((project) => {
                  const overdue = isProjectOverdue(project);
                  return (
                    <Card key={project.id} className="p-4">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          to={`/projects/${project.id}`}
                          className="font-[var(--font-heading)] text-[14px] font-semibold text-[var(--color-text-primary)] hover:text-[var(--color-primary)] hover:underline"
                        >
                          {project.name}
                        </Link>
                      </div>

                      <p className="mt-1 text-[12px] text-[var(--color-text-secondary)]">
                        {project.client_name}
                      </p>

                      <div className="mt-3 flex items-center gap-2">
                        <div
                          className="h-1.5 flex-1 overflow-hidden rounded-[var(--radius-pill)] bg-[var(--color-surface-secondary)]"
                          role="progressbar"
                          aria-valuenow={project.progress}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-label={`${project.name} progress`}
                        >
                          <div
                            className="h-full rounded-[var(--radius-pill)] bg-[var(--color-primary)]"
                            style={{
                              width: `${Math.min(100, Math.max(0, project.progress))}%`,
                            }}
                          />
                        </div>
                        <span className="text-[11px] font-semibold text-[var(--color-text-secondary)]">
                          {project.progress}%
                        </span>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--color-border)] pt-2.5 text-[12px]">
                        <span className="inline-flex items-center gap-1 text-[var(--color-text-secondary)]">
                          <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{formatProjectDate(project.due_date)}</span>
                        </span>

                        {overdue ? (
                          <StatusBadge status="Overdue" />
                        ) : project.assignee_name ? (
                          <span
                            title={project.assignee_name}
                            className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--color-primary-subtle)] text-[10px] font-bold text-[var(--color-primary)]"
                          >
                            {getAssigneeInitials(project.assignee_name)}
                          </span>
                        ) : (
                          <span className="text-[11px] text-[var(--color-text-muted)]">
                            Unassigned
                          </span>
                        )}
                      </div>
                    </Card>
                  );
                })
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
