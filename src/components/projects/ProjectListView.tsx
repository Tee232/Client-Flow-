import { Archive, Edit3, Eye, RotateCcw } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { isProjectOverdue } from '../../services/projectService';
import type { Project } from '../../types';
import {
  Badge,
  Button,
  StatusBadge,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from '../ui';
import { MemberAvatarStack, getMemberInitials } from './MemberAvatarStack';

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
  return getMemberInitials(name);
}

export interface ProjectListViewProps {
  projects: Project[];
  isOwner?: boolean;
  onEdit?: (project: Project) => void;
  onDeactivate?: (project: Project) => void;
  onReactivate?: (project: Project) => void;
}

/**
 * Displays workspace projects in a structured, interactive table view with row navigation
 * and Owner actions (View, Edit, Deactivate/Reactivate).
 */
export function ProjectListView({
  projects,
  isOwner = false,
  onEdit,
  onDeactivate,
  onReactivate,
}: ProjectListViewProps) {
  const navigate = useNavigate();

  return (
    <TableContainer>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Project</TableHead>
            <TableHead>Client</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Progress</TableHead>
            <TableHead>Due Date</TableHead>
            <TableHead>Assigned Members</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {projects.map((project) => {
            const overdue = isProjectOverdue(project);
            const isActive = project.is_active !== false;

            return (
              <TableRow
                key={project.id}
                onClick={(e) => {
                  const target = e.target as HTMLElement;
                  if (target.closest('a, button')) return;
                  navigate(`/projects/${project.id}`);
                }}
                className="cursor-pointer"
              >
                <TableCell>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/projects/${project.id}`}
                      className="font-semibold text-[var(--color-text-primary)] hover:text-[var(--color-primary)] hover:underline"
                    >
                      {project.name}
                    </Link>
                    {!isActive && <Badge tone="neutral">Deactivated</Badge>}
                  </div>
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
                        className={`h-full rounded-[var(--radius-pill)] transition-[width] duration-200 ${
                          project.progress >= 100
                            ? 'bg-[var(--color-success)]'
                            : 'bg-[var(--color-primary)]'
                        }`}
                        style={{ width: `${Math.min(100, Math.max(0, project.progress))}%` }}
                      />
                    </div>
                    <span className="w-9 text-right text-[12px] font-semibold tabular-nums text-[var(--color-text-secondary)]">
                      {project.progress}%
                    </span>
                  </div>
                </TableCell>

                <TableCell className="whitespace-nowrap text-[13px] text-[var(--color-text-secondary)]">
                  {formatProjectDate(project.due_date)}
                </TableCell>

                <TableCell>
                  <MemberAvatarStack members={project.assigned_members} maxVisible={2} />
                </TableCell>

                <TableCell className="text-right">
                  <div className="inline-flex items-center justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      leftIcon={<Eye className="h-3.5 w-3.5" />}
                      onClick={() => navigate(`/projects/${project.id}`)}
                      aria-label={`View ${project.name}`}
                    >
                      View
                    </Button>

                    {isOwner && onEdit && (
                      <Button
                        variant="ghost"
                        size="sm"
                        leftIcon={<Edit3 className="h-3.5 w-3.5" />}
                        onClick={() => onEdit(project)}
                        aria-label={`Edit ${project.name}`}
                      >
                        Edit
                      </Button>
                    )}

                    {isOwner && isActive && onDeactivate && (
                      <Button
                        variant="ghost"
                        size="sm"
                        leftIcon={<Archive className="h-3.5 w-3.5" />}
                        onClick={() => onDeactivate(project)}
                        aria-label={`Deactivate ${project.name}`}
                        className="text-[var(--color-error-text)] hover:bg-[var(--color-error-bg)]"
                      >
                        Deactivate
                      </Button>
                    )}

                    {isOwner && !isActive && onReactivate && (
                      <Button
                        variant="ghost"
                        size="sm"
                        leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                        onClick={() => onReactivate(project)}
                        aria-label={`Reactivate ${project.name}`}
                      >
                        Reactivate
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
