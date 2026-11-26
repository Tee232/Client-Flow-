import { CalendarClock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { isProjectOverdue } from '../../services/projectService';
import type { Project } from '../../types';
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  StatusBadge,
} from '../ui';

function formatDeadlineCountdown(isoDate: string): string {
  if (!isoDate) return '—';
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;

  const formatted = parsed.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.round((parsed.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) return `${formatted} (${Math.abs(diffDays)}d overdue)`;
  if (diffDays === 0) return `${formatted} (Today)`;
  if (diffDays === 1) return `${formatted} (Tomorrow)`;
  return `${formatted} (In ${diffDays}d)`;
}

/**
 * Lists projects due within the upcoming 14-day window or already overdue.
 */
export function UpcomingDeadlinesCard({ deadlines }: { deadlines: Project[] }) {
  return (
    <Card>
      <CardHeader>
        <div>
          <div className="flex items-center gap-2">
            <CardTitle>Upcoming deadlines</CardTitle>
            {deadlines.length > 0 && (
              <Badge tone="warning">{deadlines.length}</Badge>
            )}
          </div>
          <CardDescription>Deliverables due within 14 days or overdue.</CardDescription>
        </div>
      </CardHeader>

      <CardContent>
        {deadlines.length === 0 ? (
          <EmptyState
            icon={<CalendarClock className="h-5 w-5" />}
            title="No upcoming deadlines"
            description="All active projects are outside the 14-day window or already completed."
          />
        ) : (
          <ul className="divide-y divide-[var(--color-border)]">
            {deadlines.map((project) => {
              const overdue = isProjectOverdue(project);
              return (
                <li
                  key={project.id}
                  className="flex items-start justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <Link
                      to={`/projects/${project.id}`}
                      className="block truncate font-semibold text-[var(--color-text-primary)] hover:text-[var(--color-primary)] hover:underline"
                    >
                      {project.name}
                    </Link>
                    <p className="mt-0.5 truncate text-[12px] text-[var(--color-text-secondary)]">
                      {project.client_name}
                      {project.assignee_name ? ` \u2022 ${project.assignee_name}` : ' \u2022 Unassigned'}
                    </p>
                    <p
                      className={`mt-1 text-[12px] font-semibold ${
                        overdue
                          ? 'text-[var(--color-error-text)]'
                          : 'text-[var(--color-text-muted)]'
                      }`}
                    >
                      {formatDeadlineCountdown(project.due_date)}
                    </p>
                  </div>

                  <StatusBadge status={overdue ? 'Overdue' : project.status} />
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
