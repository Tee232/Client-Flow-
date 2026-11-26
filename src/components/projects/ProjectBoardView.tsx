import { Calendar } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { isProjectOverdue } from '../../services/projectService';
import type { Project, ProjectStatus } from '../../types';
import { Card, StatusBadge } from '../ui';
import { MemberAvatarStack } from './MemberAvatarStack';
import { formatProjectDate } from './ProjectListView';

const BOARD_STATUSES: ProjectStatus[] = [
  'Not started',
  'In progress',
  'In review',
  'Completed',
  'On hold',
];

export interface ProjectBoardViewProps {
  projects: Project[];
  isOwner?: boolean;
  onStatusChange?: (project: Project, newStatus: ProjectStatus) => void;
}

/**
 * Five-column Kanban board grouped by project status, supporting drag-and-drop
 * and accessible status movement for Workspace Owners.
 */
export function ProjectBoardView({
  projects,
  isOwner = false,
  onStatusChange,
}: ProjectBoardViewProps) {
  const navigate = useNavigate();
  const [draggedProjectId, setDraggedProjectId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<ProjectStatus | null>(null);

  return (
    <div
      className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5"
      aria-label="Project board view"
    >
      {BOARD_STATUSES.map((status) => {
        const columnProjects = projects.filter((p) => p.status === status);
        const isHighlighted = dragOverColumn === status;

        return (
          <section
            key={status}
            aria-label={`${status} column`}
            onDragOver={(e) => {
              if (!isOwner || !onStatusChange) return;
              e.preventDefault();
              if (dragOverColumn !== status) setDragOverColumn(status);
            }}
            onDragLeave={() => {
              if (dragOverColumn === status) setDragOverColumn(null);
            }}
            onDrop={(e) => {
              if (!isOwner || !onStatusChange) return;
              e.preventDefault();
              setDragOverColumn(null);
              const projectId = e.dataTransfer.getData('text/plain') || draggedProjectId;
              setDraggedProjectId(null);
              const targetProject = projects.find((p) => p.id === projectId);
              if (targetProject && targetProject.status !== status) {
                onStatusChange(targetProject, status);
              }
            }}
            className={`flex flex-col rounded-[var(--radius-card)] border p-3 transition-colors duration-150 ${
              isHighlighted
                ? 'border-[var(--color-primary)] bg-[var(--color-primary-subtle)]/40'
                : 'border-[var(--color-border)] bg-[var(--color-surface-secondary)]/65'
            }`}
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
                    <Card
                      key={project.id}
                      draggable={isOwner && Boolean(onStatusChange)}
                      onDragStart={(e) => {
                        setDraggedProjectId(project.id);
                        e.dataTransfer.setData('text/plain', project.id);
                      }}
                      onDragEnd={() => {
                        setDraggedProjectId(null);
                        setDragOverColumn(null);
                      }}
                      onClick={(e) => {
                        const target = e.target as HTMLElement;
                        if (target.closest('a, button, select')) return;
                        navigate(`/projects/${project.id}`);
                      }}
                      className="cursor-pointer p-4 transition-colors hover:border-[var(--color-primary)]/45"
                    >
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

                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        <StatusBadge status={project.status} />
                        {overdue && <StatusBadge status="Overdue" />}
                      </div>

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
                            className={`h-full rounded-[var(--radius-pill)] ${
                              project.progress >= 100
                                ? 'bg-[var(--color-success)]'
                                : 'bg-[var(--color-primary)]'
                            }`}
                            style={{
                              width: `${Math.min(100, Math.max(0, project.progress))}%`,
                            }}
                          />
                        </div>
                        <span className="text-[11px] font-semibold tabular-nums text-[var(--color-text-secondary)]">
                          {project.progress}%
                        </span>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--color-border)] pt-2.5 text-[12px]">
                        <span className="inline-flex items-center gap-1 text-[var(--color-text-secondary)]">
                          <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{formatProjectDate(project.due_date)}</span>
                        </span>

                        <MemberAvatarStack members={project.assigned_members} maxVisible={2} />
                      </div>

                      {isOwner && onStatusChange && (
                        <div className="mt-3 border-t border-[var(--color-border)] pt-2.5">
                          <label className="sr-only" htmlFor={`move-${project.id}`}>
                            Move {project.name} status
                          </label>
                          <select
                            id={`move-${project.id}`}
                            aria-label={`Move ${project.name} to status`}
                            value={project.status}
                            onChange={(e) =>
                              onStatusChange(project, e.target.value as ProjectStatus)
                            }
                            className="h-8 w-full rounded-[var(--radius-xs)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] px-2 text-[12px] font-medium text-[var(--color-text-primary)] cursor-pointer"
                          >
                            {BOARD_STATUSES.map((opt) => (
                              <option key={opt} value={opt}>
                                Move to: {opt}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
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
