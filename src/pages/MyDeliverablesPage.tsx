import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  CircleDot,
  Clock3,
  ExternalLink,
  FileText,
  FolderKanban,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { PageHeader } from '../components/layout';
import {
  Badge,
  Button,
  Card,
  Drawer,
  EmptyState,
  Input,
  LoadingState,
  Select,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
  Textarea,
  useToast,
} from '../components/ui';
import { useWorkspace } from '../hooks/useWorkspace';
import {
  createProjectBlocker,
  listWorkspaceProjects,
  ProjectError,
  submitDeliverable,
  updateDeliverableStatus,
} from '../services/projectService';
import type {
  DeliverableReviewRecord,
  DeliverableStatus,
  DeliverableSubmission,
  DeliverableSubmissionType,
  Project,
  ProjectBlocker,
  ProjectDeliverable,
  ProjectMilestone,
} from '../types';

type DeadlineFilter = 'all' | 'overdue' | 'upcoming' | 'none';
type DrawerView = 'details' | 'submit' | 'blocker';

interface MemberDeliverableItem {
  project: Project;
  deliverable: ProjectDeliverable;
  milestone: ProjectMilestone | undefined;
  blockers: ProjectBlocker[];
}

const DELIVERABLE_STATUSES: DeliverableStatus[] = [
  'Not started',
  'In progress',
  'Submitted',
  'Approved',
  'Revision requested',
];

function statusTone(status: DeliverableStatus) {
  switch (status) {
    case 'Approved':
      return 'success' as const;
    case 'Submitted':
      return 'primary' as const;
    case 'Revision requested':
      return 'warning' as const;
    case 'In progress':
      return 'info' as const;
    default:
      return 'neutral' as const;
  }
}

function formatDate(value?: string): string {
  if (!value) return 'No due date';
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatTimestamp(value?: string): string {
  if (!value) return 'No updates yet';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function daysFromToday(value?: string): number | null {
  if (!value) return null;
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((date.getTime() - today.getTime()) / 86_400_000);
}

function deadlineText(item: MemberDeliverableItem): string {
  const days = daysFromToday(item.deliverable.due_date);
  if (days === null) return 'No due date';
  if (item.deliverable.status !== 'Approved' && days < 0) {
    return `Overdue · ${formatDate(item.deliverable.due_date)}`;
  }
  if (days === 0) return 'Due today';
  if (days === 1) return 'Due tomorrow';
  return formatDate(item.deliverable.due_date);
}

function latestUpdate(item: MemberDeliverableItem): string | undefined {
  const timestamps = [
    item.deliverable.updated_at,
    item.deliverable.latest_submission?.submitted_at,
    item.deliverable.latest_review?.created_at,
    ...item.blockers.flatMap((blocker) => [blocker.created_at, blocker.resolved_at]),
  ].filter((value): value is string => Boolean(value));
  return timestamps.sort((a, b) => Date.parse(b) - Date.parse(a))[0];
}

function getSubmissionHistory(deliverable: ProjectDeliverable): DeliverableSubmission[] {
  const history = [...deliverable.submissions];
  if (
    deliverable.latest_submission &&
    !history.some((item) => item.id === deliverable.latest_submission?.id)
  ) {
    history.push(deliverable.latest_submission);
  }
  return history.sort((a, b) => Date.parse(b.submitted_at) - Date.parse(a.submitted_at));
}

function getReviewHistory(deliverable: ProjectDeliverable): DeliverableReviewRecord[] {
  const history = [...deliverable.review_history];
  if (
    deliverable.latest_review &&
    !history.some((item) => item.id === deliverable.latest_review?.id)
  ) {
    history.push(deliverable.latest_review);
  }
  return history.sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
}

function safeHttpUrl(value?: string): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.toString() : null;
  } catch {
    return null;
  }
}

export function MyDeliverablesPage() {
  const { workspace, user, role, isLoading: workspaceLoading } = useWorkspace();
  const { pushToast } = useToast();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [projectFilter, setProjectFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [deadlineFilter, setDeadlineFilter] = useState<DeadlineFilter>('all');
  const [selectedDeliverableId, setSelectedDeliverableId] = useState<string | null>(null);
  const [drawerView, setDrawerView] = useState<DrawerView>('details');
  const [mutating, setMutating] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [submissionType, setSubmissionType] = useState<DeliverableSubmissionType>('file');
  const [submissionName, setSubmissionName] = useState('');
  const [submissionUrl, setSubmissionUrl] = useState('');
  const [submissionNote, setSubmissionNote] = useState('');
  const [blockerTitle, setBlockerTitle] = useState('');
  const [blockerDescription, setBlockerDescription] = useState('');

  const loadProjects = useCallback(async () => {
    if (workspaceLoading) return;
    if (!workspace?.id || !user?.id) {
      setProjects([]);
      setLoadError('Your active workspace or member account could not be found.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError(null);
    try {
      setProjects(await listWorkspaceProjects(workspace.id));
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Unable to load your deliverables.');
    } finally {
      setLoading(false);
    }
  }, [user?.id, workspace?.id, workspaceLoading]);

  useEffect(() => {
    void loadProjects();
  }, [loadProjects]);

  const assignedItems = useMemo<MemberDeliverableItem[]>(() => {
    if (!user?.id) return [];
    return projects.flatMap((project) => {
      const isAssignedToProject =
        project.assigned_to === user.id ||
        project.assigned_members.some((member) => member.user_id === user.id);
      if (!isAssignedToProject) return [];

      return project.deliverables
        .filter((deliverable) => deliverable.assignee_user_id === user.id)
        .map((deliverable) => ({
          project,
          deliverable,
          milestone: project.milestones.find(
            (milestone) => milestone.id === deliverable.milestone_id
          ),
          blockers: project.blockers
            .filter((blocker) => blocker.deliverable_id === deliverable.id)
            .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)),
        }));
    });
  }, [projects, user?.id]);

  const selectedItem = useMemo(
    () => assignedItems.find((item) => item.deliverable.id === selectedDeliverableId) ?? null,
    [assignedItems, selectedDeliverableId]
  );

  const projectOptions = useMemo(
    () =>
      Array.from(
        new Map(assignedItems.map(({ project }) => [project.id, project.name])).entries()
      )
        .map(([value, label]) => ({ value, label }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    [assignedItems]
  );

  const visibleItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    return assignedItems
      .filter(({ project, deliverable }) => {
        if (projectFilter !== 'all' && project.id !== projectFilter) return false;
        if (statusFilter !== 'all' && deliverable.status !== statusFilter) return false;
        if (
          query &&
          !deliverable.title.toLowerCase().includes(query) &&
          !project.name.toLowerCase().includes(query)
        ) {
          return false;
        }

        const days = daysFromToday(deliverable.due_date);
        if (
          deadlineFilter === 'overdue' &&
          (days === null || days >= 0 || deliverable.status === 'Approved')
        ) {
          return false;
        }
        if (
          deadlineFilter === 'upcoming' &&
          (days === null || days < 0 || deliverable.status === 'Approved')
        ) {
          return false;
        }
        if (deadlineFilter === 'none' && days !== null) return false;
        return true;
      })
      .sort((a, b) => {
        const aDue = a.deliverable.due_date ?? '9999-12-31';
        const bDue = b.deliverable.due_date ?? '9999-12-31';
        return aDue.localeCompare(bDue) || a.deliverable.title.localeCompare(b.deliverable.title);
      });
  }, [assignedItems, deadlineFilter, projectFilter, search, statusFilter]);

  const statusCounts = useMemo(
    () =>
      DELIVERABLE_STATUSES.reduce<Record<DeliverableStatus, number>>(
        (counts, status) => {
          counts[status] = assignedItems.filter(
            (item) => item.deliverable.status === status
          ).length;
          return counts;
        },
        {
          'Not started': 0,
          'In progress': 0,
          Submitted: 0,
          Approved: 0,
          'Revision requested': 0,
        }
      ),
    [assignedItems]
  );

  const replaceProject = (updatedProject: Project) => {
    setProjects((current) =>
      current.map((project) => (project.id === updatedProject.id ? updatedProject : project))
    );
  };

  const closeDrawer = () => {
    setSelectedDeliverableId(null);
    setDrawerView('details');
    setActionError(null);
  };

  const openDetails = (deliverableId: string) => {
    setSelectedDeliverableId(deliverableId);
    setDrawerView('details');
    setActionError(null);
  };

  const handleStatusChange = async (status: 'Not started' | 'In progress') => {
    if (!workspace?.id || !user || role !== 'Member' || !selectedItem) return;
    setMutating(true);
    setActionError(null);
    try {
      const updatedProject = await updateDeliverableStatus({
        workspaceId: workspace.id,
        projectId: selectedItem.project.id,
        deliverableId: selectedItem.deliverable.id,
        actorUserId: user.id,
        actorRole: role,
        actorName: user.full_name,
        status,
      });
      replaceProject(updatedProject);
      pushToast({
        title: 'Progress updated',
        description: `${selectedItem.deliverable.title} is now ${status.toLowerCase()}.`,
        variant: 'success',
      });
    } catch (error) {
      setActionError(error instanceof ProjectError ? error.message : 'Unable to update progress.');
    } finally {
      setMutating(false);
    }
  };

  const openSubmissionForm = () => {
    if (!selectedItem) return;
    setSubmissionType(selectedItem.deliverable.latest_submission?.type ?? 'file');
    setSubmissionName('');
    setSubmissionUrl('');
    setSubmissionNote('');
    setActionError(null);
    setDrawerView('submit');
  };

  const handleSubmitWork = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!workspace?.id || !user || role !== 'Member' || !selectedItem) return;
    setActionError(null);
    setMutating(true);
    try {
      const updatedProject = await submitDeliverable({
        workspaceId: workspace.id,
        projectId: selectedItem.project.id,
        deliverableId: selectedItem.deliverable.id,
        actorUserId: user.id,
        actorRole: role,
        actorName: user.full_name,
        submissionType,
        name: submissionName.trim(),
        url: submissionUrl.trim() || undefined,
        note: submissionNote.trim() || undefined,
      });
      replaceProject(updatedProject);
      setDrawerView('details');
      setSubmissionName('');
      setSubmissionUrl('');
      setSubmissionNote('');
      pushToast({
        title: 'Work submitted',
        description: 'Your deliverable is now awaiting owner review.',
        variant: 'success',
      });
    } catch (error) {
      setActionError(error instanceof ProjectError ? error.message : 'Unable to submit your work.');
    } finally {
      setMutating(false);
    }
  };

  const openBlockerForm = () => {
    setBlockerTitle('');
    setBlockerDescription('');
    setActionError(null);
    setDrawerView('blocker');
  };

  const handleReportBlocker = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!workspace?.id || !user || role !== 'Member' || !selectedItem) return;
    setActionError(null);
    setMutating(true);
    try {
      const updatedProject = await createProjectBlocker({
        workspaceId: workspace.id,
        projectId: selectedItem.project.id,
        actorUserId: user.id,
        actorRole: role,
        actorName: user.full_name,
        title: blockerTitle.trim(),
        description: blockerDescription.trim(),
        deliverableId: selectedItem.deliverable.id,
      });
      replaceProject(updatedProject);
      setDrawerView('details');
      setBlockerTitle('');
      setBlockerDescription('');
      pushToast({
        title: 'Blocker reported',
        description: 'The Workspace Owner can now review this blocker.',
        variant: 'success',
      });
    } catch (error) {
      setActionError(error instanceof ProjectError ? error.message : 'Unable to report the blocker.');
    } finally {
      setMutating(false);
    }
  };

  const hasFilters =
    Boolean(search) ||
    projectFilter !== 'all' ||
    statusFilter !== 'all' ||
    deadlineFilter !== 'all';
  const clearFilters = () => {
    setSearch('');
    setProjectFilter('all');
    setStatusFilter('all');
    setDeadlineFilter('all');
  };

  const summaryCards = [
    { label: 'Total deliverables', value: assignedItems.length, icon: FolderKanban, tone: 'neutral' as const },
    { label: 'Not started', value: statusCounts['Not started'], icon: CircleDot, tone: 'neutral' as const },
    { label: 'In progress', value: statusCounts['In progress'], icon: Clock3, tone: 'info' as const },
    { label: 'Submitted', value: statusCounts.Submitted, icon: Send, tone: 'primary' as const },
    { label: 'Approved', value: statusCounts.Approved, icon: CheckCircle2, tone: 'success' as const },
    { label: 'Revision requested', value: statusCounts['Revision requested'], icon: RotateCcw, tone: 'warning' as const },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Deliverables"
        description="Review your assigned work, share progress, and respond to owner feedback."
      />

      {loading || workspaceLoading ? (
        <LoadingState label="Loading your deliverables..." />
      ) : loadError ? (
        <div
          role="alert"
          className="flex flex-col items-start justify-between gap-4 rounded-[var(--radius-card)] border border-[var(--color-error)]/30 bg-[var(--color-error-bg)] p-5 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3 text-[14px] text-[var(--color-error-text)]">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">Unable to load your deliverables</p>
              <p className="mt-0.5">{loadError}</p>
            </div>
          </div>
          <Button variant="outline" onClick={() => void loadProjects()}>
            Try again
          </Button>
        </div>
      ) : (
        <>
          <section
            aria-label="My deliverable summary"
            className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6"
          >
            {summaryCards.map(({ label, value, icon: Icon, tone }) => (
              <Card key={label} className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[12px] font-semibold leading-5 text-[var(--color-text-secondary)]">
                    {label}
                  </p>
                  <span
                    className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-control)] ${
                      tone === 'success'
                        ? 'bg-[var(--color-success-bg)] text-[var(--color-success-text)]'
                        : tone === 'warning'
                          ? 'bg-[var(--color-warning-bg)] text-[var(--color-warning-text)]'
                          : tone === 'info'
                            ? 'bg-[var(--color-info-bg)] text-[var(--color-info-text)]'
                            : tone === 'primary'
                              ? 'bg-[var(--color-primary-subtle)] text-[var(--color-primary)]'
                              : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)]'
                    }`}
                    aria-hidden="true"
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                </div>
                <p className="mt-3 font-[var(--font-heading)] text-[26px] font-bold leading-none tabular-nums text-[var(--color-text-primary)]">
                  {value}
                </p>
              </Card>
            ))}
          </section>

          <Card className="p-4 md:p-5">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-[minmax(240px,1.5fr)_repeat(3,minmax(160px,1fr))_auto] xl:items-end">
              <div className="relative">
                <Input
                  label="Search deliverables"
                  type="search"
                  placeholder="Deliverable or project name"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
                <Search
                  className="pointer-events-none absolute right-3 top-[38px] h-4 w-4 text-[var(--color-text-muted)]"
                  aria-hidden="true"
                />
              </div>
              <Select
                label="Project"
                value={projectFilter}
                onChange={(event) => setProjectFilter(event.target.value)}
                options={[{ value: 'all', label: 'All projects' }, ...projectOptions]}
              />
              <Select
                label="Status"
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                options={[
                  { value: 'all', label: 'All statuses' },
                  ...DELIVERABLE_STATUSES.map((status) => ({ value: status, label: status })),
                ]}
              />
              <Select
                label="Deadline"
                value={deadlineFilter}
                onChange={(event) => setDeadlineFilter(event.target.value as DeadlineFilter)}
                options={[
                  { value: 'all', label: 'All deadlines' },
                  { value: 'overdue', label: 'Overdue' },
                  { value: 'upcoming', label: 'Upcoming' },
                  { value: 'none', label: 'No due date' },
                ]}
              />
              <Button
                variant="ghost"
                className="justify-self-start xl:justify-self-end"
                onClick={clearFilters}
                disabled={!hasFilters}
              >
                Clear filters
              </Button>
            </div>
          </Card>

          {assignedItems.length === 0 ? (
            <EmptyState
              icon={<FileText className="h-5 w-5" />}
              title="No deliverables assigned"
              description="Deliverables assigned to you by the Workspace Owner will appear here."
            />
          ) : visibleItems.length === 0 ? (
            <EmptyState
              icon={<Search className="h-5 w-5" />}
              title="No matching deliverables"
              description="Try changing your search or filters to see your assigned work."
              action={
                <Button variant="outline" onClick={clearFilters}>
                  Clear filters
                </Button>
              }
            />
          ) : (
            <section aria-label="Assigned deliverables">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <p className="text-[13px] text-[var(--color-text-secondary)]">
                  Showing <span className="font-semibold text-[var(--color-text-primary)]">{visibleItems.length}</span> of {assignedItems.length} assigned
                  {assignedItems.length === 1 ? ' deliverable' : ' deliverables'}
                </p>
              </div>
              <TableContainer>
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead>Deliverable</TableHead>
                      <TableHead>Project</TableHead>
                      <TableHead>Due date</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Latest update</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {visibleItems.map((item) => {
                      const overdue =
                        item.deliverable.status !== 'Approved' &&
                        (daysFromToday(item.deliverable.due_date) ?? 0) < 0;
                      return (
                        <TableRow key={item.deliverable.id}>
                          <TableCell className="min-w-[220px]">
                            <button
                              type="button"
                              onClick={() => openDetails(item.deliverable.id)}
                              className="text-left font-semibold text-[var(--color-text-primary)] hover:text-[var(--color-primary)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
                            >
                              {item.deliverable.title}
                              <span className="sr-only"> — view details</span>
                            </button>
                          </TableCell>
                          <TableCell className="min-w-[160px] text-[var(--color-text-secondary)]">
                            {item.project.name}
                          </TableCell>
                          <TableCell className="min-w-[150px]">
                            <span className={overdue ? 'font-semibold text-[var(--color-error-text)]' : ''}>
                              {deadlineText(item)}
                            </span>
                          </TableCell>
                          <TableCell>
                            <Badge tone={statusTone(item.deliverable.status)}>
                              {item.deliverable.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="min-w-[170px] text-[12px] text-[var(--color-text-secondary)]">
                            {formatTimestamp(latestUpdate(item))}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            </section>
          )}
        </>
      )}

      <Drawer
        open={Boolean(selectedItem)}
        onClose={closeDrawer}
        title={
          drawerView === 'submit'
            ? 'Submit work'
            : drawerView === 'blocker'
              ? 'Report a blocker'
              : selectedItem?.deliverable.title ?? 'Deliverable details'
        }
        description={
          drawerView === 'details'
            ? selectedItem?.project.name
            : drawerView === 'submit'
              ? 'Share a file reference or link with the Workspace Owner.'
              : 'Tell the Workspace Owner what is preventing progress.'
        }
        size="lg"
      >
        {selectedItem && drawerView === 'details' && (
          <div className="space-y-5">
            {actionError && (
              <p role="alert" className="rounded-[var(--radius-control)] bg-[var(--color-error-bg)] px-3 py-2 text-[13px] text-[var(--color-error-text)]">
                {actionError}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={statusTone(selectedItem.deliverable.status)}>
                {selectedItem.deliverable.status}
              </Badge>
              {selectedItem.deliverable.due_date && (
                <Badge
                  tone={
                    selectedItem.deliverable.status !== 'Approved' &&
                    (daysFromToday(selectedItem.deliverable.due_date) ?? 0) < 0
                      ? 'error'
                      : 'neutral'
                  }
                  icon={<CalendarDays className="h-3.5 w-3.5" />}
                >
                  {deadlineText(selectedItem)}
                </Badge>
              )}
            </div>

            <dl className="grid grid-cols-1 gap-3 rounded-[var(--radius-control)] bg-[var(--color-surface-secondary)] p-4 sm:grid-cols-2">
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">Project</dt>
                <dd className="mt-1 text-[13px] font-medium text-[var(--color-text-primary)]">{selectedItem.project.name}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">Milestone</dt>
                <dd className="mt-1 text-[13px] font-medium text-[var(--color-text-primary)]">{selectedItem.milestone?.name ?? 'No milestone listed'}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">Due date</dt>
                <dd className="mt-1 text-[13px] font-medium text-[var(--color-text-primary)]">{formatDate(selectedItem.deliverable.due_date)}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">Latest update</dt>
                <dd className="mt-1 text-[13px] font-medium text-[var(--color-text-primary)]">{formatTimestamp(latestUpdate(selectedItem))}</dd>
              </div>
            </dl>

            <section>
              <h3 className="text-[14px] font-semibold text-[var(--color-text-primary)]">Description &amp; owner instructions</h3>
              <p className="mt-2 whitespace-pre-wrap text-[13px] leading-5 text-[var(--color-text-secondary)]">
                {selectedItem.deliverable.description || 'No additional instructions were provided.'}
              </p>
            </section>

            <section className="space-y-3 border-t border-[var(--color-border)] pt-4">
              <div>
                <h3 className="text-[14px] font-semibold text-[var(--color-text-primary)]">Your progress</h3>
                <p className="mt-1 text-[12px] text-[var(--color-text-secondary)]">
                  Submitted or approved work is locked until the owner requests a revision.
                </p>
              </div>
              {selectedItem.deliverable.status === 'Submitted' ||
              selectedItem.deliverable.status === 'Approved' ? (
                <p className="rounded-[var(--radius-control)] border border-[var(--color-border)] px-3 py-2.5 text-[13px] text-[var(--color-text-secondary)]">
                  {selectedItem.deliverable.status === 'Submitted'
                    ? 'Your work is awaiting owner review.'
                    : 'This deliverable has been approved.'}
                </p>
              ) : (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                  <div className="flex-1">
                    <Select
                      label="Your status"
                      value={
                        selectedItem.deliverable.status === 'Revision requested'
                          ? 'Revision requested'
                          : selectedItem.deliverable.status
                      }
                      onChange={(event) => {
                        if (
                          event.target.value === 'Not started' ||
                          event.target.value === 'In progress'
                        ) {
                          void handleStatusChange(event.target.value);
                        }
                      }}
                      disabled={mutating}
                      options={[
                        { value: 'Not started', label: 'Not started' },
                        { value: 'In progress', label: 'In progress' },
                        ...(selectedItem.deliverable.status === 'Revision requested'
                          ? [{ value: 'Revision requested', label: 'Revision requested', disabled: true }]
                          : []),
                      ]}
                    />
                  </div>
                  <Button
                    onClick={openSubmissionForm}
                    disabled={mutating}
                    leftIcon={<Send className="h-4 w-4" />}
                  >
                    {selectedItem.deliverable.status === 'Revision requested'
                      ? 'Submit revision'
                      : 'Submit work'}
                  </Button>
                </div>
              )}
              {selectedItem.deliverable.status === 'Revision requested' &&
                selectedItem.deliverable.latest_review?.comment && (
                  <div className="rounded-[var(--radius-control)] border border-[var(--color-warning)]/30 bg-[var(--color-warning-bg)] p-3">
                    <p className="text-[12px] font-semibold text-[var(--color-warning-text)]">Revision requested</p>
                    <p className="mt-1 whitespace-pre-wrap text-[13px] text-[var(--color-text-primary)]">
                      {selectedItem.deliverable.latest_review.comment}
                    </p>
                  </div>
                )}
            </section>

            <section className="border-t border-[var(--color-border)] pt-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-[14px] font-semibold text-[var(--color-text-primary)]">Blockers</h3>
                  <p className="mt-1 text-[12px] text-[var(--color-text-secondary)]">Blockers linked to this deliverable.</p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={openBlockerForm}
                  leftIcon={<ShieldAlert className="h-4 w-4" />}
                >
                  Report blocker
                </Button>
              </div>
              {selectedItem.blockers.length === 0 ? (
                <p className="mt-3 text-[13px] text-[var(--color-text-muted)]">No blockers reported for this deliverable.</p>
              ) : (
                <ul className="mt-3 space-y-3">
                  {selectedItem.blockers.map((blocker) => (
                    <li key={blocker.id} className="rounded-[var(--radius-control)] border border-[var(--color-border)] p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-[13px] font-semibold text-[var(--color-text-primary)]">{blocker.title}</p>
                        <Badge tone={blocker.status === 'Resolved' ? 'success' : 'warning'}>
                          {blocker.status}
                        </Badge>
                      </div>
                      <p className="mt-1 whitespace-pre-wrap text-[13px] text-[var(--color-text-secondary)]">{blocker.description}</p>
                      <p className="mt-2 text-[11px] text-[var(--color-text-muted)]">
                        Reported {formatTimestamp(blocker.created_at)}
                        {blocker.resolved_at ? ` · Resolved ${formatTimestamp(blocker.resolved_at)}` : ''}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="border-t border-[var(--color-border)] pt-4">
              <h3 className="text-[14px] font-semibold text-[var(--color-text-primary)]">Submission history</h3>
              {getSubmissionHistory(selectedItem.deliverable).length === 0 ? (
                <p className="mt-2 text-[13px] text-[var(--color-text-muted)]">No work has been submitted yet.</p>
              ) : (
                <ul className="mt-3 space-y-3">
                  {getSubmissionHistory(selectedItem.deliverable).map((submission) => {
                    const url = safeHttpUrl(submission.url);
                    return (
                      <li key={submission.id} className="rounded-[var(--radius-control)] bg-[var(--color-surface-secondary)] p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-[13px] font-semibold text-[var(--color-text-primary)]">{submission.name}</p>
                          <Badge tone="neutral">{submission.type === 'file' ? 'File reference' : 'Link'}</Badge>
                        </div>
                        {submission.note && (
                          <p className="mt-1 whitespace-pre-wrap text-[13px] text-[var(--color-text-secondary)]">{submission.note}</p>
                        )}
                        {url && (
                          <a
                            href={url}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-2 inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--color-primary)] hover:underline"
                          >
                            Open submission <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        )}
                        <p className="mt-2 text-[11px] text-[var(--color-text-muted)]">
                          Submitted by {submission.submitted_by_name} · {formatTimestamp(submission.submitted_at)}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <section className="border-t border-[var(--color-border)] pt-4">
              <h3 className="text-[14px] font-semibold text-[var(--color-text-primary)]">Owner feedback</h3>
              {getReviewHistory(selectedItem.deliverable).length === 0 ? (
                <p className="mt-2 text-[13px] text-[var(--color-text-muted)]">No owner feedback yet.</p>
              ) : (
                <ul className="mt-3 space-y-3">
                  {getReviewHistory(selectedItem.deliverable).map((review) => (
                    <li key={review.id} className="rounded-[var(--radius-control)] border border-[var(--color-border)] p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Badge tone={review.decision === 'Approved' ? 'success' : 'warning'}>
                          {review.decision}
                        </Badge>
                        <span className="text-[11px] text-[var(--color-text-muted)]">
                          {formatTimestamp(review.created_at)}
                        </span>
                      </div>
                      {review.comment && (
                        <p className="mt-2 whitespace-pre-wrap text-[13px] text-[var(--color-text-secondary)]">{review.comment}</p>
                      )}
                      <p className="mt-2 text-[11px] text-[var(--color-text-muted)]">By {review.reviewer_name}</p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}

        {selectedItem && drawerView === 'submit' && (
          <form onSubmit={handleSubmitWork} className="space-y-4">
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<ArrowLeft className="h-4 w-4" />}
              onClick={() => {
                setActionError(null);
                setDrawerView('details');
              }}
            >
              Back to details
            </Button>
            {actionError && (
              <p role="alert" className="rounded-[var(--radius-control)] bg-[var(--color-error-bg)] px-3 py-2 text-[13px] text-[var(--color-error-text)]">
                {actionError}
              </p>
            )}
            <Select
              label="Submission type"
              value={submissionType}
              onChange={(event) => setSubmissionType(event.target.value as DeliverableSubmissionType)}
              options={[
                { value: 'file', label: 'File reference' },
                { value: 'link', label: 'External link' },
              ]}
            />
            <Input
              label={submissionType === 'file' ? 'File name or reference' : 'Link title'}
              value={submissionName}
              onChange={(event) => setSubmissionName(event.target.value)}
              maxLength={120}
              required
              autoComplete="off"
            />
            <Input
              label={submissionType === 'file' ? 'Reference URL (optional)' : 'Submission URL'}
              type="url"
              value={submissionUrl}
              onChange={(event) => setSubmissionUrl(event.target.value)}
              required={submissionType === 'link'}
              helperText="This is a reference only; files are not uploaded or stored."
              placeholder="https://"
            />
            <Textarea
              label="Submission note"
              value={submissionNote}
              onChange={(event) => setSubmissionNote(event.target.value)}
              rows={3}
              maxLength={500}
              helperText="Add a short note for the owner (optional)."
            />
            <div className="flex justify-end gap-2 border-t border-[var(--color-border)] pt-4">
              <Button
                variant="outline"
                onClick={() => {
                  setActionError(null);
                  setDrawerView('details');
                }}
                disabled={mutating}
              >
                Cancel
              </Button>
              <Button type="submit" loading={mutating} leftIcon={<Send className="h-4 w-4" />}>
                Submit for review
              </Button>
            </div>
          </form>
        )}

        {selectedItem && drawerView === 'blocker' && (
          <form onSubmit={handleReportBlocker} className="space-y-4">
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<ArrowLeft className="h-4 w-4" />}
              onClick={() => {
                setActionError(null);
                setDrawerView('details');
              }}
            >
              Back to details
            </Button>
            <p className="rounded-[var(--radius-control)] bg-[var(--color-surface-secondary)] px-3 py-2 text-[13px] text-[var(--color-text-secondary)]">
              Reporting a blocker for <span className="font-semibold text-[var(--color-text-primary)]">{selectedItem.deliverable.title}</span>.
            </p>
            {actionError && (
              <p role="alert" className="rounded-[var(--radius-control)] bg-[var(--color-error-bg)] px-3 py-2 text-[13px] text-[var(--color-error-text)]">
                {actionError}
              </p>
            )}
            <Input
              label="Issue summary"
              value={blockerTitle}
              onChange={(event) => setBlockerTitle(event.target.value)}
              maxLength={120}
              required
              autoComplete="off"
            />
            <Textarea
              label="What is blocking your work?"
              value={blockerDescription}
              onChange={(event) => setBlockerDescription(event.target.value)}
              rows={4}
              maxLength={1000}
              required
              helperText="This report will be visible to the Workspace Owner."
            />
            <div className="flex justify-end gap-2 border-t border-[var(--color-border)] pt-4">
              <Button
                variant="outline"
                onClick={() => {
                  setActionError(null);
                  setDrawerView('details');
                }}
                disabled={mutating}
              >
                Cancel
              </Button>
              <Button type="submit" loading={mutating} leftIcon={<ShieldAlert className="h-4 w-4" />}>
                Report blocker
              </Button>
            </div>
          </form>
        )}
      </Drawer>
    </div>
  );
}
