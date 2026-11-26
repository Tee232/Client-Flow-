import {
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  FolderKanban,
  Layers,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import type { DashboardSummary } from '../../services/projectService';
import { Card } from '../ui';

interface MetricCardItem {
  label: string;
  value: number;
  subtitle: string;
  to: string;
  icon: typeof FolderKanban;
  toneClasses: string;
}

/**
 * Four-column interactive KPI summary cards computed from workspace projects.
 */
export function DashboardSummaryCards({ summary }: { summary: DashboardSummary }) {
  const completionRate =
    summary.totalProjects > 0
      ? Math.round((summary.completedProjects / summary.totalProjects) * 100)
      : 0;

  const activeParts: string[] = [];
  if (summary.inProgressCount > 0) activeParts.push(`${summary.inProgressCount} in progress`);
  if (summary.inReviewCount > 0) activeParts.push(`${summary.inReviewCount} in review`);
  if (summary.notStartedCount > 0) activeParts.push(`${summary.notStartedCount} not started`);
  if (summary.onHoldCount > 0) activeParts.push(`${summary.onHoldCount} on hold`);

  const activeSubtitle =
    activeParts.length > 0 ? activeParts.slice(0, 2).join(' \u2022 ') : 'No active deliverables';

  const deadlineSubtitle =
    summary.overdueCount > 0
      ? `${summary.overdueCount} overdue \u2022 14-day window`
      : 'Due within the next 14 days';

  const items: MetricCardItem[] = [
    {
      label: 'Total projects',
      value: summary.totalProjects,
      subtitle:
        summary.totalProjects > 0
          ? `${summary.averageCompletion}% average completion`
          : 'All workspace projects',
      to: '/projects',
      icon: Layers,
      toneClasses: 'bg-[var(--color-primary-subtle)] text-[var(--color-primary)]',
    },
    {
      label: 'Active projects',
      value: summary.activeProjects,
      subtitle: activeSubtitle,
      to: '/projects?status=In+progress',
      icon: FolderKanban,
      toneClasses: 'bg-[var(--color-info-bg)] text-[var(--color-info-text)]',
    },
    {
      label: 'Completed projects',
      value: summary.completedProjects,
      subtitle: `${completionRate}% of workspace total`,
      to: '/projects?status=Completed',
      icon: CheckCircle2,
      toneClasses: 'bg-[var(--color-success-bg)] text-[var(--color-success-text)]',
    },
    {
      label: 'Upcoming deadlines',
      value: summary.upcomingDeadlinesCount,
      subtitle: deadlineSubtitle,
      to: '/projects',
      icon: CalendarClock,
      toneClasses:
        summary.overdueCount > 0
          ? 'bg-[var(--color-error-bg)] text-[var(--color-error-text)]'
          : 'bg-[var(--color-warning-bg)] text-[var(--color-warning-text)]',
    },
  ];

  return (
    <section
      aria-label="Workspace project summary"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <Link
            key={item.label}
            to={item.to}
            className="group block rounded-[var(--radius-card)] focus-visible:outline-2 focus-visible:outline-[var(--color-primary)]"
          >
            <Card className="h-full p-5 transition-colors duration-150 group-hover:border-[var(--color-primary)]/45">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[13px] font-semibold text-[var(--color-text-secondary)]">
                    {item.label}
                  </p>
                  <p className="mt-2 font-[var(--font-heading)] text-[32px] font-bold leading-none tabular-nums text-[var(--color-text-primary)]">
                    {item.value}
                  </p>
                </div>
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-control)] ${item.toneClasses}`}
                  aria-hidden="true"
                >
                  <Icon className="h-5 w-5" />
                </div>
              </div>

              <div className="mt-3.5 flex items-center justify-between gap-2 text-[12px] text-[var(--color-text-muted)]">
                <span className="truncate">{item.subtitle}</span>
                <ArrowUpRight
                  className="h-3.5 w-3.5 shrink-0 text-[var(--color-text-muted)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--color-primary)]"
                  aria-hidden="true"
                />
              </div>
            </Card>
          </Link>
        );
      })}
    </section>
  );
}
