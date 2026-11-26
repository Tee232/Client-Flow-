import { CalendarClock, CheckCircle2, FolderKanban, Layers } from 'lucide-react';
import { Card } from '../ui';
import type { DashboardSummary } from '../../services/projectService';

interface MetricCardItem {
  label: string;
  value: number;
  subtitle: string;
  icon: typeof FolderKanban;
  toneClasses: string;
}

/**
 * Four-column KPI summary cards computed from workspace projects.
 */
export function DashboardSummaryCards({ summary }: { summary: DashboardSummary }) {
  const items: MetricCardItem[] = [
    {
      label: 'Total projects',
      value: summary.totalProjects,
      subtitle: 'All workspace projects',
      icon: Layers,
      toneClasses: 'bg-[var(--color-primary-subtle)] text-[var(--color-primary)]',
    },
    {
      label: 'Active projects',
      value: summary.activeProjects,
      subtitle: 'Currently in flight or queued',
      icon: FolderKanban,
      toneClasses: 'bg-[var(--color-info-bg)] text-[var(--color-info-text)]',
    },
    {
      label: 'Completed projects',
      value: summary.completedProjects,
      subtitle: 'Delivered to clients',
      icon: CheckCircle2,
      toneClasses: 'bg-[var(--color-success-bg)] text-[var(--color-success-text)]',
    },
    {
      label: 'Upcoming deadlines',
      value: summary.upcomingDeadlinesCount,
      subtitle: 'Due within 14 days or overdue',
      icon: CalendarClock,
      toneClasses: 'bg-[var(--color-warning-bg)] text-[var(--color-warning-text)]',
    },
  ];

  return (
    <section aria-label="Workspace project summary" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <Card key={item.label} className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[13px] font-semibold text-[var(--color-text-secondary)]">
                  {item.label}
                </p>
                <p className="mt-2 font-[var(--font-heading)] text-[32px] font-bold leading-none text-[var(--color-text-primary)]">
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
            <p className="mt-3 text-[12px] text-[var(--color-text-muted)]">{item.subtitle}</p>
          </Card>
        );
      })}
    </section>
  );
}
