import { CalendarClock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { isProjectOverdue } from '../../services/projectService';
import type { Project } from '../../types';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  StatusBadge,
} from '../ui';

function formatShortDate(isoDate: string): string {
  if (!isoDate) return '—';
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Lists projects due within the upcoming deadline window (or overdue).
 */
export function UpcomingDeadlinesCard({ deadlines }: { deadlines: Project[] }) {
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Upcoming deadlines</CardTitle>
          <CardDescription>Projects due in the next 14 days.</CardDescription>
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
                  className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <Link
                      to={`/projects/${project.id}`}
                      className="block truncate font-semibold text-[var(--color-text-primary)] hover:text-[var(--color-primary)] hover:underline"
                    >
                      {project.name}
                    </Link>
                    <p className="mt-0.5 truncate text-[12px] text-[var(--color-text-secondary)]">
                      {project.client_name} &bull; Due {formatShortDate(project.due_date)}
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
