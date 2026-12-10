import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  FolderKanban,
  Layers3,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import { Link } from 'react-router-dom';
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

interface TeamMemberDashboardProps {
  projects: Project[];
  memberUserId: string;
  memberName: string;
  workspaceName: string;
}

function startOfToday(): Date {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

function daysFromToday(dateStr?: string): number | null {
  if (!dateStr) return null;
  const date = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(date.getTime())) return null;
  return Math.round((date.getTime() - startOfToday().getTime()) / 86400000);
}

function formatDate(dateStr?: string): string {
  if (!dateStr) return 'No date';
  const date = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function deadlineLabel(dateStr?: string): string {
  const diff = daysFromToday(dateStr);
  if (diff === null) return 'No deadline';
  if (diff < 0) return `${formatDate(dateStr)} (${Math.abs(diff)}d overdue)`;
  if (diff === 0) return `${formatDate(dateStr)} (Today)`;
  if (diff === 1) return `${formatDate(dateStr)} (Tomorrow)`;
  return `${formatDate(dateStr)} (In ${diff}d)`;
}

export function TeamMemberDashboard({
  projects,
  memberUserId,
  memberName,
  workspaceName,
}: TeamMemberDashboardProps) {
  const assignedProjects = projects.filter((project) =>
    project.assigned_members.some((member) => member.user_id === memberUserId)
  );
  const assignedDeliverables = assignedProjects.flatMap((project) =>
    project.deliverables.filter((deliverable) => deliverable.assignee_user_id === memberUserId)
  );

  const activeProjects = assignedProjects.filter(
    (project) => project.status !== 'Completed' && project.status !== 'On hold'
  );
  const completedProjects = assignedProjects.filter((project) => project.status === 'Completed');
  const approvedDeliverables = assignedDeliverables.filter(
    (deliverable) => deliverable.status === 'Approved'
  ).length;
  const completionRate = assignedDeliverables.length > 0
    ? Math.round((approvedDeliverables / assignedDeliverables.length) * 100)
    : 0;

  const overdueDeliverables = assignedDeliverables.filter((deliverable) => {
    const diff = daysFromToday(deliverable.due_date);
    return deliverable.status !== 'Approved' && diff !== null && diff < 0;
  });
  const revisionDeliverables = assignedDeliverables.filter(
    (deliverable) => deliverable.status === 'Revision requested'
  );
  const unresolvedBlockers = assignedProjects.flatMap((project) =>
    (project.blockers ?? []).filter((blocker) => {
      if (blocker.status !== 'Open') return false;
      if (!blocker.deliverable_id) return true;
      return assignedDeliverables.some(
        (deliverable) => deliverable.id === blocker.deliverable_id
      );
    }).map((blocker) => ({ blocker, project }))
  );
  const workAtRisk = new Set([
    ...overdueDeliverables.map((deliverable) => `deliverable:${deliverable.id}`),
    ...revisionDeliverables.map((deliverable) => `deliverable:${deliverable.id}`),
    ...unresolvedBlockers.map(({ blocker }) => `blocker:${blocker.id}`),
  ]).size;

  const blockedDeliverableIds = new Set(
    unresolvedBlockers
      .map(({ blocker }) => blocker.deliverable_id)
      .filter((id): id is string => Boolean(id))
  );
  const statusCounts = {
    'Not started': 0,
    'In progress': 0,
    Submitted: 0,
    Approved: 0,
    Blocked: 0,
  };
  assignedDeliverables.forEach((deliverable) => {
    if (blockedDeliverableIds.has(deliverable.id)) {
      statusCounts.Blocked += 1;
    } else if (deliverable.status === 'Not started') {
      statusCounts['Not started'] += 1;
    } else if (deliverable.status === 'In progress' || deliverable.status === 'Revision requested') {
      statusCounts['In progress'] += 1;
    } else if (deliverable.status === 'Submitted') {
      statusCounts.Submitted += 1;
    } else if (deliverable.status === 'Approved') {
      statusCounts.Approved += 1;
    }
  });

  const chartSegments = [
    { label: 'Not started', value: statusCounts['Not started'], color: 'var(--color-text-muted)' },
    { label: 'In progress', value: statusCounts['In progress'], color: 'var(--color-info)' },
    { label: 'Submitted', value: statusCounts.Submitted, color: 'var(--color-primary)' },
    { label: 'Approved', value: statusCounts.Approved, color: 'var(--color-success)' },
    { label: 'Blocked', value: statusCounts.Blocked, color: 'var(--color-error)' },
  ];
  const totalDeliverableStatuses = assignedDeliverables.length;
  let cumulativePercent = 0;
  const donutStops = chartSegments.map((segment) => {
    const start = cumulativePercent;
    const percent = totalDeliverableStatuses > 0
      ? (segment.value / totalDeliverableStatuses) * 100
      : 0;
    cumulativePercent += percent;
    return `${segment.color} ${start}% ${cumulativePercent}%`;
  });
  const donutBackground = totalDeliverableStatuses > 0
    ? `conic-gradient(${donutStops.join(', ')})`
    : 'conic-gradient(var(--color-surface-secondary) 0 100%)';

  const recentProjects = [...assignedProjects]
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
    .slice(0, 4);

  const upcomingDeliverables = assignedDeliverables
    .filter((deliverable) => {
      const diff = daysFromToday(deliverable.due_date);
      return deliverable.status !== 'Approved' && diff !== null && diff >= 0 && diff <= 14;
    })
    .sort((a, b) => (a.due_date ?? '').localeCompare(b.due_date ?? ''))
    .slice(0, 4);

  const upcomingMilestones = assignedProjects
    .flatMap((project) =>
      project.milestones
        .filter((milestone) => {
          const diff = daysFromToday(milestone.target_date);
          return milestone.status !== 'Completed' && diff !== null && diff >= 0 && diff <= 14;
        })
        .map((milestone) => ({ milestone, project }))
    )
    .sort((a, b) => a.milestone.target_date.localeCompare(b.milestone.target_date))
    .slice(0, 3);

  const now = startOfToday();
  const trendBuckets = Array.from({ length: 6 }, (_, index) => {
    const end = new Date(now);
    end.setDate(end.getDate() - (5 - index) * 7);
    const start = new Date(end);
    start.setDate(start.getDate() - 6);
    return {
      label: end.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      count: 0,
    };
  });
  assignedDeliverables.forEach((deliverable) => {
    if (deliverable.status !== 'Approved') return;
    const completed = new Date(deliverable.updated_at);
    if (Number.isNaN(completed.getTime())) return;
    trendBuckets.forEach((bucket, index) => {
      const end = new Date(now);
      end.setDate(end.getDate() - (5 - index) * 7);
      end.setHours(23, 59, 59, 999);
      const start = new Date(end);
      start.setDate(start.getDate() - 6);
      start.setHours(0, 0, 0, 0);
      if (completed >= start && completed <= end) bucket.count += 1;
    });
  });
  const maxTrendCount = Math.max(1, ...trendBuckets.map((bucket) => bucket.count));

  const firstName = memberName.trim().split(/\s+/)[0] ?? memberName;
  const workloadText = assignedDeliverables.length === 0
    ? `You have no assigned deliverables in ${workspaceName}.`
    : `You have ${assignedDeliverables.length} assigned ${assignedDeliverables.length === 1 ? 'deliverable' : 'deliverables'} across ${assignedProjects.length} ${assignedProjects.length === 1 ? 'project' : 'projects'} in ${workspaceName}.`;

  const metricCards = [
    {
      label: 'Total assigned projects',
      value: assignedProjects.length,
      subtitle: `${activeProjects.length} currently active`,
      icon: FolderKanban,
      tone: 'bg-[var(--color-primary-subtle)] text-[var(--color-primary)]',
    },
    {
      label: 'Active projects',
      value: activeProjects.length,
      subtitle: activeProjects.length > 0 ? 'Work is moving forward' : 'No active project work',
      icon: Layers3,
      tone: 'bg-[var(--color-info-bg)] text-[var(--color-info-text)]',
    },
    {
      label: 'Completed projects',
      value: completedProjects.length,
      subtitle: `${assignedProjects.length > 0 ? Math.round((completedProjects.length / assignedProjects.length) * 100) : 0}% of assigned projects`,
      icon: CheckCircle2,
      tone: 'bg-[var(--color-success-bg)] text-[var(--color-success-text)]',
    },
    {
      label: 'Completion rate',
      value: `${completionRate}%`,
      subtitle: `${approvedDeliverables} of ${assignedDeliverables.length} deliverables approved`,
      icon: CheckCircle2,
      tone: 'bg-[var(--color-success-bg)] text-[var(--color-success-text)]',
    },
    {
      label: 'Work at risk',
      value: workAtRisk,
      subtitle: `${overdueDeliverables.length} overdue • ${revisionDeliverables.length} revision • ${unresolvedBlockers.length} blocker`,
      icon: ShieldAlert,
      tone: workAtRisk > 0
        ? 'bg-[var(--color-error-bg)] text-[var(--color-error-text)]'
        : 'bg-[var(--color-success-bg)] text-[var(--color-success-text)]',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="border-b border-[var(--color-border)] pb-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <p className="font-[var(--font-heading)] text-[16px] font-medium tracking-tight text-[var(--color-text-secondary)] sm:text-[18px]">
                Dashboard
              </p>
              <span className="hidden h-1 w-1 rounded-full bg-[var(--color-border-strong)] sm:inline-block" aria-hidden="true" />
              <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--color-text-muted)]">
                {workspaceName}
              </p>
            </div>
            <h1 className="mt-2 font-[var(--font-heading)] text-[1.5rem] font-bold tracking-tight text-[var(--color-text-primary)]">
              Welcome back, {firstName}
            </h1>
            <p className="mt-2 max-w-3xl text-[14px] leading-6 text-[var(--color-text-secondary)] sm:text-[15px]">
              {workloadText}
            </p>
          </div>
        </div>
      </div>

      <section aria-label="Personal work summary" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {metricCards.map((metric) => {
          const Icon = metric.icon;
          return (
            <Card key={metric.label} className="h-full p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[13px] font-semibold text-[var(--color-text-secondary)]">
                    {metric.label}
                  </p>
                  <p className="mt-2 font-[var(--font-heading)] text-[32px] font-bold leading-none tabular-nums text-[var(--color-text-primary)]">
                    {metric.value}
                  </p>
                </div>
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-control)] ${metric.tone}`} aria-hidden="true">
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-3.5 truncate text-[12px] text-[var(--color-text-muted)]">{metric.subtitle}</p>
            </Card>
          );
        })}
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        <Card className="xl:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Deliverable status</CardTitle>
              <CardDescription>Distribution across work assigned to you.</CardDescription>
            </div>
            <Badge tone="neutral">{assignedDeliverables.length} total</Badge>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <div
                role="img"
                aria-label={`Deliverable status distribution: ${chartSegments.map((segment) => `${segment.label} ${segment.value}`).join(', ')}`}
                className="relative mx-auto h-44 w-44 shrink-0 rounded-full"
                style={{ background: donutBackground }}
              >
                <div className="absolute inset-[25px] flex flex-col items-center justify-center rounded-full bg-[var(--color-surface)] text-center">
                  <span className="font-[var(--font-heading)] text-[28px] font-bold text-[var(--color-text-primary)]">
                    {assignedDeliverables.length}
                  </span>
                  <span className="text-[12px] font-semibold text-[var(--color-text-muted)]">deliverables</span>
                </div>
              </div>
              <div className="min-w-0 flex-1">
                {assignedDeliverables.length === 0 && (
                  <p className="mb-3 text-[13px] text-[var(--color-text-secondary)]">
                    No deliverables are assigned yet. Every status is currently at zero.
                  </p>
                )}
                <ul className="space-y-2.5">
                  {chartSegments.map((segment) => (
                    <li key={segment.label} className="flex items-center justify-between gap-3 text-[13px]">
                      <span className="flex items-center gap-2 text-[var(--color-text-secondary)]">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: segment.color }} aria-hidden="true" />
                        {segment.label}
                      </span>
                      <span className="font-semibold tabular-nums text-[var(--color-text-primary)]">{segment.value}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="xl:col-span-3">
          <CardHeader>
            <div>
              <CardTitle>Productivity trend</CardTitle>
              <CardDescription>Approved deliverables by weekly completion period.</CardDescription>
            </div>
            <Badge tone="success">{approvedDeliverables} approved</Badge>
          </CardHeader>
          <CardContent>
            {assignedDeliverables.length === 0 && (
              <p className="mb-2 text-[13px] text-[var(--color-text-secondary)]">
                No deliverables assigned yet; completed work will appear here over time.
              </p>
            )}
            <div
              className="flex h-52 items-end gap-3 border-b border-[var(--color-border)] px-2 pt-4"
              role="img"
              aria-label={assignedDeliverables.length === 0
                ? 'No deliverables assigned; zero completions across the last six weekly periods'
                : 'Deliverables completed over six weekly periods'}
            >
              {trendBuckets.map((bucket) => (
                <div key={bucket.label} className="flex h-full flex-1 flex-col justify-end text-center">
                  <span className="mb-1 text-[11px] font-semibold tabular-nums text-[var(--color-text-secondary)]">
                    {bucket.count}
                  </span>
                  <div
                    className="mx-auto w-full max-w-10 rounded-t-[var(--radius-control)] bg-[var(--color-primary)]"
                    style={{ height: `${Math.max(bucket.count > 0 ? 18 : 4, (bucket.count / maxTrendCount) * 150)}px` }}
                    aria-hidden="true"
                  />
                  <span className="mt-2 whitespace-nowrap text-[10px] text-[var(--color-text-muted)]">{bucket.label}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <CardHeader>
            <div>
              <CardTitle>Recent projects</CardTitle>
              <CardDescription>Your most recently active assigned workstreams.</CardDescription>
            </div>
            <span className="inline-flex min-h-[36px] items-center gap-1.5 text-[13px] font-semibold text-[var(--color-text-muted)]">
              {assignedProjects.length} assigned
            </span>
          </CardHeader>
          <CardContent>
            {recentProjects.length === 0 ? (
              <EmptyState
                icon={<FolderKanban className="h-5 w-5" />}
                title="No assigned projects"
                description="Projects assigned to you will appear here."
              />
            ) : (
              <ul className="divide-y divide-[var(--color-border)]">
                {recentProjects.map((project) => (
                  <li key={project.id} className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <Link to={`/projects/${project.id}`} className="block truncate font-semibold text-[var(--color-text-primary)] hover:text-[var(--color-primary)] hover:underline">
                        {project.name}
                      </Link>
                      <p className="mt-0.5 text-[12px] text-[var(--color-text-secondary)]">{project.client_name}</p>
                    </div>
                    <div className="flex min-w-[150px] items-center justify-end gap-3">
                      <StatusBadge status={project.status} />
                      <div className="flex w-24 items-center gap-2">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--color-surface-secondary)]" role="progressbar" aria-valuenow={project.progress} aria-valuemin={0} aria-valuemax={100} aria-label={`${project.name} progress`}>
                          <div className="h-full rounded-full bg-[var(--color-primary)]" style={{ width: `${Math.min(100, Math.max(0, project.progress))}%` }} />
                        </div>
                        <span className="w-8 text-right text-[12px] font-semibold tabular-nums">{project.progress}%</span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Upcoming deadlines</CardTitle>
              <CardDescription>Deliverables and milestones in the next 14 days.</CardDescription>
            </div>
            <Badge tone="warning">{upcomingDeliverables.length + upcomingMilestones.length}</Badge>
          </CardHeader>
          <CardContent>
            {upcomingDeliverables.length === 0 && upcomingMilestones.length === 0 ? (
              <EmptyState
                icon={<CalendarClock className="h-5 w-5" />}
                title="No deadlines approaching"
                description="No assigned deliverables or milestones are due within 14 days."
              />
            ) : (
              <ul className="divide-y divide-[var(--color-border)]">
                {upcomingDeliverables.map((deliverable) => {
                  const project = assignedProjects.find((item) => item.id === deliverable.project_id);
                  return (
                    <li key={`deliverable:${deliverable.id}`} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-semibold text-[var(--color-text-primary)]">{deliverable.title}</p>
                          <p className="mt-0.5 truncate text-[12px] text-[var(--color-text-secondary)]">{project?.name ?? 'Assigned project'}</p>
                        </div>
                        <Badge tone="warning">Deliverable</Badge>
                      </div>
                      <p className="mt-1 text-[12px] font-semibold text-[var(--color-text-muted)]">{deadlineLabel(deliverable.due_date)}</p>
                    </li>
                  );
                })}
                {upcomingMilestones.map(({ milestone, project }) => (
                  <li key={`milestone:${milestone.id}`} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-semibold text-[var(--color-text-primary)]">{milestone.name}</p>
                        <p className="mt-0.5 truncate text-[12px] text-[var(--color-text-secondary)]">{project.name}</p>
                      </div>
                      <Badge tone="neutral">Milestone</Badge>
                    </div>
                    <p className="mt-1 text-[12px] font-semibold text-[var(--color-text-muted)]">{deadlineLabel(milestone.target_date)}</p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Work needing attention</CardTitle>
            <CardDescription>Overdue work, revision feedback, and unresolved blockers.</CardDescription>
          </div>
          {workAtRisk > 0 && <Badge tone="error">{workAtRisk} items</Badge>}
        </CardHeader>
        <CardContent>
          {workAtRisk === 0 ? (
            <EmptyState
              icon={<CheckCircle2 className="h-5 w-5" />}
              title="No work needs attention"
              description="No overdue deliverables, revision requests, or unresolved blockers are assigned to you."
            />
          ) : (
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
              {overdueDeliverables.map((deliverable) => {
                const project = assignedProjects.find((item) => item.id === deliverable.project_id);
                return (
                  <div key={`overdue:${deliverable.id}`} className="rounded-[var(--radius-control)] border border-[var(--color-border)] p-4">
                    <div className="flex items-start gap-2.5">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-error-text)]" aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-error-text)]">Overdue</p>
                        <p className="mt-1 truncate text-[13px] font-semibold text-[var(--color-text-primary)]">{deliverable.title}</p>
                        <p className="mt-1 text-[12px] text-[var(--color-text-secondary)]">{project?.name ?? 'Assigned project'}</p>
                        <p className="mt-2 text-[12px] font-semibold text-[var(--color-error-text)]">{deadlineLabel(deliverable.due_date)}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
              {revisionDeliverables.map((deliverable) => {
                const project = assignedProjects.find((item) => item.id === deliverable.project_id);
                return (
                  <div key={`revision:${deliverable.id}`} className="rounded-[var(--radius-control)] border border-[var(--color-border)] p-4">
                    <div className="flex items-start gap-2.5">
                      <RotateCcw className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-warning-text)]" aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-warning-text)]">Revision requested</p>
                        <p className="mt-1 truncate text-[13px] font-semibold text-[var(--color-text-primary)]">{deliverable.title}</p>
                        <p className="mt-1 text-[12px] text-[var(--color-text-secondary)]">{project?.name ?? 'Assigned project'}</p>
                        {deliverable.latest_review?.comment && (
                          <p className="mt-2 line-clamp-2 text-[12px] text-[var(--color-text-secondary)]">“{deliverable.latest_review.comment}”</p>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
              {unresolvedBlockers.map(({ blocker, project }) => (
                <div key={`blocker:${blocker.id}`} className="rounded-[var(--radius-control)] border border-[var(--color-border)] p-4">
                  <div className="flex items-start gap-2.5">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-error-text)]" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-error-text)]">Unresolved blocker</p>
                      <p className="mt-1 truncate text-[13px] font-semibold text-[var(--color-text-primary)]">{blocker.title}</p>
                      <p className="mt-1 line-clamp-2 text-[12px] text-[var(--color-text-secondary)]">{blocker.description}</p>
                      <p className="mt-2 text-[12px] text-[var(--color-text-muted)]">{project.name}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
