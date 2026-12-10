import {
  Activity,
  AlertCircle,
  Archive,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  ExternalLink,
  FileText,
  FolderOpen,
  Link2,
  MoreHorizontal,
  Plus,
  RotateCcw,
  ShieldAlert,
  Target,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '../components/layout';
import {
  MemberAvatarStack,
  ProjectFormDrawer,
  formatProjectDate,
  getMemberInitials,
} from '../components/projects';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Checkbox,
  Drawer,
  DropdownMenu,
  EmptyState,
  Input,
  LoadingState,
  Select,
  StatusBadge,
  Textarea,
  useToast,
} from '../components/ui';
import { usePermissions } from '../hooks/usePermissions';
import { useWorkspace } from '../hooks/useWorkspace';
import {
  ProjectError,
  addProjectFile,
  addProjectLink,
  createProjectBlocker,
  createProjectDeliverable,
  createProjectMilestone,
  deactivateProject,
  deleteProject,
  getProjectById,
  isProjectOverdue,
  listWorkspaceAssignees,
  reactivateProject,
  removeProjectFile,
  removeProjectLink,
  removeProjectMember,
  resolveProjectBlocker,
  reviewDeliverable,
  submitDeliverable,
  updateDeliverableStatus,
  updateProject,
  updateProjectFile,
  updateProjectLink,
  type WorkspaceAssignee,
} from '../services/projectService';
import type { Project, ProjectDeliverable, ProjectFile, ProjectLink, ProjectStatus } from '../types';

type ProjectTab = 'overview' | 'progress' | 'resources' | 'team' | 'activity';

const STATUS_OPTIONS = [
  { value: 'Not started', label: 'Not started' },
  { value: 'In progress', label: 'In progress' },
  { value: 'In review', label: 'In review' },
  { value: 'Completed', label: 'Completed' },
  { value: 'On hold', label: 'On hold' },
];

function healthTone(health: Project['health']) {
  if (health === 'Delayed') return 'error' as const;
  if (health === 'At Risk') return 'warning' as const;
  return 'success' as const;
}

function deliverableTone(status: ProjectDeliverable['status']) {
  if (status === 'Approved') return 'success' as const;
  if (status === 'Submitted') return 'primary' as const;
  if (status === 'Revision requested') return 'warning' as const;
  if (status === 'In progress') return 'info' as const;
  return 'neutral' as const;
}

function milestoneTone(status: Project['milestones'][number]['status']) {
  if (status === 'Completed') return 'success' as const;
  if (status === 'In progress') return 'info' as const;
  return 'neutral' as const;
}

function formatShortDate(isoDate: string): string {
  if (!isoDate) return '—';
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function formatTimestamp(isoString: string): string {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return isoString;
  return parsed.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

/**
 * Tabbed project details workspace supporting Overview, Files & Links, Team, and Activity,
 * with right-side slide-in drawers for editing, resource management, team assignment,
 * deactivation/reactivation, and deletion.
 */
export function ProjectDetailsPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const { workspace, user, role, isLoading: workspaceLoading } = useWorkspace();
  const { isOwner, canDeleteProjects } = usePermissions();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const [project, setProject] = useState<Project | null>(null);
  const [assignees, setAssignees] = useState<WorkspaceAssignee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ProjectTab>('overview');

  // Inline Overview editable form state
  const [name, setName] = useState('');
  const [clientName, setClientName] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('Not started');
  const [progress, setProgress] = useState('0');
  const [startDate, setStartDate] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Drawers
  const [editDrawerOpen, setEditDrawerOpen] = useState(false);
  const [deactivateDrawerOpen, setDeactivateDrawerOpen] = useState(false);
  const [deleteDrawerOpen, setDeleteDrawerOpen] = useState(false);
  const [mutatingState, setMutatingState] = useState(false);

  // File Drawer
  const [fileDrawerOpen, setFileDrawerOpen] = useState(false);
  const [editingFile, setEditingFile] = useState<ProjectFile | null>(null);
  const [fileName, setFileName] = useState('');
  const [fileType, setFileType] = useState('PDF');
  const [fileSize, setFileSize] = useState('1.0 MB');
  const [fileUrl, setFileUrl] = useState('');
  const [fileError, setFileError] = useState<string | null>(null);

  // Link Drawer
  const [linkDrawerOpen, setLinkDrawerOpen] = useState(false);
  const [editingLink, setEditingLink] = useState<ProjectLink | null>(null);
  const [linkTitle, setLinkTitle] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [linkCategory, setLinkCategory] = useState('Design');
  const [linkError, setLinkError] = useState<string | null>(null);

  // Assign Team Drawer
  const [teamDrawerOpen, setTeamDrawerOpen] = useState(false);
  const [selectedTeamIds, setSelectedTeamIds] = useState<string[]>([]);

  // Progress tab (Owner actions)
  const [milestoneDrawerOpen, setMilestoneDrawerOpen] = useState(false);
  const [milestoneName, setMilestoneName] = useState('');
  const [milestoneDescription, setMilestoneDescription] = useState('');
  const [milestoneTargetDate, setMilestoneTargetDate] = useState('');
  const [milestoneError, setMilestoneError] = useState<string | null>(null);
  const [deliverableDrawerOpen, setDeliverableDrawerOpen] = useState(false);
  const [deliverableTitle, setDeliverableTitle] = useState('');
  const [deliverableDescription, setDeliverableDescription] = useState('');
  const [deliverableMilestoneId, setDeliverableMilestoneId] = useState('');
  const [deliverableAssigneeId, setDeliverableAssigneeId] = useState('');
  const [deliverableDueDate, setDeliverableDueDate] = useState('');
  const [deliverableError, setDeliverableError] = useState<string | null>(null);
  const [reviewDrawerOpen, setReviewDrawerOpen] = useState(false);
  const [reviewingDeliverable, setReviewingDeliverable] = useState<ProjectDeliverable | null>(null);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewSubmitting, setReviewSubmitting] = useState<'approve' | 'revision' | null>(null);
  const [submissionDrawerOpen, setSubmissionDrawerOpen] = useState(false);
  const [submittingDeliverable, setSubmittingDeliverable] = useState<ProjectDeliverable | null>(null);
  const [submissionType, setSubmissionType] = useState<'file' | 'link'>('file');
  const [submissionName, setSubmissionName] = useState('');
  const [submissionUrl, setSubmissionUrl] = useState('');
  const [submissionNote, setSubmissionNote] = useState('');
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const [blockerDrawerOpen, setBlockerDrawerOpen] = useState(false);
  const [blockerTitle, setBlockerTitle] = useState('');
  const [blockerDescription, setBlockerDescription] = useState('');
  const [blockerDeliverableId, setBlockerDeliverableId] = useState('');
  const [blockerError, setBlockerError] = useState<string | null>(null);

  const hydrateForm = (record: Project) => {
    setName(record.name);
    setClientName(record.client_name);
    setDescription(record.description);
    setStatus(record.status);
    setProgress(String(record.progress));
    setStartDate(record.start_date || record.created_at.slice(0, 10));
    setDueDate(record.due_date);
  };

  const loadDetails = useCallback(async () => {
    if (workspaceLoading) return;
    if (!workspace?.id || !projectId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const [record, memberRows] = await Promise.all([
        getProjectById(workspace.id, projectId),
        listWorkspaceAssignees(workspace.id),
      ]);
      if (
        record &&
        role === 'Member' &&
        record.assigned_to !== user?.id &&
        !record.assigned_members.some((member) => member.user_id === user?.id)
      ) {
        setProject(null);
        setError('You are not assigned to this project.');
        return;
      }
      setProject(record);
      setAssignees(memberRows);
      if (record) {
        hydrateForm(record);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load project details.'
      );
    } finally {
      setLoading(false);
    }
  }, [workspace?.id, projectId, workspaceLoading, role, user?.id]);

  useEffect(() => {
    void loadDetails();
  }, [loadDetails]);

  useEffect(() => {
    if (!isOwner && activeTab === 'activity') setActiveTab('overview');
  }, [isOwner, activeTab]);

  const canEditPermittedFields = isOwner;

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isOwner || !workspace?.id || !project || !user?.id || !role) return;

    setSaveError(null);
    const parsedProgress = Number(progress);
    if (
      progress.trim() === '' ||
      Number.isNaN(parsedProgress) ||
      parsedProgress < 0 ||
      parsedProgress > 100
    ) {
      setSaveError('Progress must be between 0 and 100.');
      return;
    }

    if (isOwner && (!name.trim() || !clientName.trim() || !dueDate)) {
      setSaveError('Project name, client name, and due date are required.');
      return;
    }

    setSaving(true);
    try {
      const updated = await updateProject({
        workspaceId: workspace.id,
        projectId: project.id,
        actorUserId: user.id,
        actorRole: role,
        actorName: user.full_name,
        ...(isOwner
          ? {
              name,
              client_name: clientName,
              start_date: startDate,
              due_date: dueDate,
            }
          : {}),
        description,
        status,
        progress: parsedProgress,
      });
      setProject(updated);
      hydrateForm(updated);
      pushToast({
        title: 'Project updated',
        description: `${updated.name} changes have been saved.`,
        variant: 'success',
      });
    } catch (err) {
      setSaveError(
        err instanceof ProjectError
          ? err.message
          : 'Unable to update project. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivateToggle = async () => {
    if (!workspace?.id || !project || !user?.id || !role) return;
    setMutatingState(true);
    try {
      const updated =
        project.is_active !== false
          ? await deactivateProject({
              workspaceId: workspace.id,
              projectId: project.id,
              actorUserId: user.id,
              actorRole: role,
              actorName: user.full_name,
            })
          : await reactivateProject({
              workspaceId: workspace.id,
              projectId: project.id,
              actorUserId: user.id,
              actorRole: role,
              actorName: user.full_name,
            });
      setProject(updated);
      hydrateForm(updated);
      setDeactivateDrawerOpen(false);
      pushToast({
        title: updated.is_active ? 'Project reactivated' : 'Project deactivated',
        description: `${updated.name} is now ${updated.is_active ? 'active' : 'archived'}.`,
        variant: updated.is_active ? 'success' : 'info',
      });
    } catch (err) {
      pushToast({
        title: 'Action failed',
        description: err instanceof ProjectError ? err.message : 'Unable to update state.',
        variant: 'error',
      });
    } finally {
      setMutatingState(false);
    }
  };

  const handleDelete = async () => {
    if (!workspace?.id || !project || !role) return;
    setMutatingState(true);
    try {
      await deleteProject(workspace.id, project.id, role);
      pushToast({
        title: 'Project deleted',
        description: `${project.name} was removed from the workspace.`,
        variant: 'info',
      });
      navigate('/projects', { replace: true });
    } catch (err) {
      setSaveError(
        err instanceof ProjectError ? err.message : 'Unable to delete project.'
      );
      setDeleteDrawerOpen(false);
    } finally {
      setMutatingState(false);
    }
  };

  // File handlers
  const openAddFileDrawer = () => {
    setEditingFile(null);
    setFileName('');
    setFileType('PDF');
    setFileSize('1.0 MB');
    setFileUrl('');
    setFileError(null);
    setFileDrawerOpen(true);
  };

  const openEditFileDrawer = (file: ProjectFile) => {
    setEditingFile(file);
    setFileName(file.name);
    setFileType(file.file_type);
    setFileSize(file.size_label ?? '1.0 MB');
    setFileUrl(file.url ?? '');
    setFileError(null);
    setFileDrawerOpen(true);
  };

  const handleFileSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!workspace?.id || !project || !role || !user) return;
    setFileError(null);

    if (!fileName.trim()) {
      setFileError('File name is required.');
      return;
    }

    try {
      const updated = editingFile
        ? await updateProjectFile({
            workspaceId: workspace.id,
            projectId: project.id,
            fileId: editingFile.id,
            actorRole: role,
            actorName: user.full_name,
            name: fileName,
            file_type: fileType,
            size_label: fileSize,
            url: fileUrl,
          })
        : await addProjectFile({
            workspaceId: workspace.id,
            projectId: project.id,
            actorRole: role,
            actorName: user.full_name,
            name: fileName,
            file_type: fileType,
            size_label: fileSize,
            url: fileUrl,
          });
      setProject(updated);
      setFileDrawerOpen(false);
      pushToast({
        title: editingFile ? 'File updated' : 'File added',
        description: `${fileName.trim()} saved to project files.`,
        variant: 'success',
      });
    } catch (err) {
      setFileError(err instanceof ProjectError ? err.message : 'Unable to save file.');
    }
  };

  const handleRemoveFile = async (file: ProjectFile) => {
    if (!workspace?.id || !project || !role || !user) return;
    try {
      const updated = await removeProjectFile({
        workspaceId: workspace.id,
        projectId: project.id,
        fileId: file.id,
        actorRole: role,
        actorName: user.full_name,
      });
      setProject(updated);
      pushToast({
        title: 'File removed',
        description: `${file.name} removed from project.`,
        variant: 'info',
      });
    } catch (err) {
      pushToast({
        title: 'Unable to remove file',
        description: err instanceof ProjectError ? err.message : 'Please try again.',
        variant: 'error',
      });
    }
  };

  // Link handlers
  const openAddLinkDrawer = () => {
    setEditingLink(null);
    setLinkTitle('');
    setLinkUrl('https://');
    setLinkCategory('Design');
    setLinkError(null);
    setLinkDrawerOpen(true);
  };

  const openEditLinkDrawer = (link: ProjectLink) => {
    setEditingLink(link);
    setLinkTitle(link.title);
    setLinkUrl(link.url);
    setLinkCategory(link.category ?? 'Design');
    setLinkError(null);
    setLinkDrawerOpen(true);
  };

  const handleLinkSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!workspace?.id || !project || !role || !user) return;
    setLinkError(null);

    try {
      const updated = editingLink
        ? await updateProjectLink({
            workspaceId: workspace.id,
            projectId: project.id,
            linkId: editingLink.id,
            actorRole: role,
            actorName: user.full_name,
            title: linkTitle,
            url: linkUrl,
            category: linkCategory,
          })
        : await addProjectLink({
            workspaceId: workspace.id,
            projectId: project.id,
            actorRole: role,
            actorName: user.full_name,
            title: linkTitle,
            url: linkUrl,
            category: linkCategory,
          });
      setProject(updated);
      setLinkDrawerOpen(false);
      pushToast({
        title: editingLink ? 'Link updated' : 'Link added',
        description: `${linkTitle.trim()} added to project resources.`,
        variant: 'success',
      });
    } catch (err) {
      setLinkError(err instanceof ProjectError ? err.message : 'Unable to save link.');
    }
  };

  const handleRemoveLink = async (link: ProjectLink) => {
    if (!workspace?.id || !project || !role || !user) return;
    try {
      const updated = await removeProjectLink({
        workspaceId: workspace.id,
        projectId: project.id,
        linkId: link.id,
        actorRole: role,
        actorName: user.full_name,
      });
      setProject(updated);
      pushToast({
        title: 'Link removed',
        description: `${link.title} removed from project.`,
        variant: 'info',
      });
    } catch (err) {
      pushToast({
        title: 'Unable to remove link',
        description: err instanceof ProjectError ? err.message : 'Please try again.',
        variant: 'error',
      });
    }
  };

  // Team assignment handlers
  const openTeamDrawer = () => {
    if (!project) return;
    setSelectedTeamIds(project.assigned_members.map((m) => m.user_id));
    setTeamDrawerOpen(true);
  };

  const openCreateMilestoneDrawer = () => {
    setMilestoneError(null);
    setMilestoneName('');
    setMilestoneDescription('');
    setMilestoneTargetDate('');
    setMilestoneDrawerOpen(true);
  };

  const openCreateDeliverableDrawer = () => {
    setDeliverableError(null);
    setDeliverableTitle('');
    setDeliverableDescription('');
    setDeliverableMilestoneId(project?.milestones[0]?.id ?? '');
    setDeliverableAssigneeId(project?.assigned_members[0]?.user_id ?? '');
    setDeliverableDueDate('');
    setDeliverableDrawerOpen(true);
  };

  const openReviewDrawer = (deliverable: ProjectDeliverable) => {
    if (!isOwner) return;
    setReviewingDeliverable(deliverable);
    setReviewComment(deliverable.latest_review?.comment ?? '');
    setReviewError(null);
    setReviewDrawerOpen(true);
  };

  const openSubmissionDrawer = (deliverable: ProjectDeliverable) => {
    setSubmittingDeliverable(deliverable);
    setSubmissionType(deliverable.latest_submission?.type ?? 'file');
    setSubmissionName('');
    setSubmissionUrl('');
    setSubmissionNote('');
    setSubmissionError(null);
    setSubmissionDrawerOpen(true);
  };

  const handleDeliverableStatusChange = async (
    deliverable: ProjectDeliverable,
    nextStatus: 'Not started' | 'In progress'
  ) => {
    if (!workspace?.id || !project || !user?.id || !role) return;
    setMutatingState(true);
    try {
      const updated = await updateDeliverableStatus({
        workspaceId: workspace.id,
        projectId: project.id,
        deliverableId: deliverable.id,
        actorUserId: user.id,
        actorRole: role,
        actorName: user.full_name,
        status: nextStatus,
      });
      setProject(updated);
    } catch (err) {
      pushToast({
        title: 'Unable to update deliverable',
        description: err instanceof ProjectError ? err.message : 'Please try again.',
        variant: 'error',
      });
    } finally {
      setMutatingState(false);
    }
  };

  const handleSubmitDeliverable = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!workspace?.id || !project || !submittingDeliverable || !user?.id || !role) return;
    const name = submissionName.trim();
    if (!name) {
      setSubmissionError(submissionType === 'file' ? 'File name or reference is required.' : 'Link title is required.');
      return;
    }
    if (submissionType === 'link' && !submissionUrl.trim()) {
      setSubmissionError('A link URL is required.');
      return;
    }

    setSubmissionError(null);
    setMutatingState(true);
    try {
      const updated = await submitDeliverable({
        workspaceId: workspace.id,
        projectId: project.id,
        deliverableId: submittingDeliverable.id,
        actorUserId: user.id,
        actorRole: role,
        actorName: user.full_name,
        submissionType,
        name,
        url: submissionUrl.trim() || undefined,
        note: submissionNote.trim() || undefined,
      });
      setProject(updated);
      setSubmissionDrawerOpen(false);
      setSubmittingDeliverable(null);
      pushToast({
        title: 'Work submitted',
        description: `${name} was submitted for owner review.`,
        variant: 'success',
      });
    } catch (err) {
      setSubmissionError(err instanceof ProjectError ? err.message : 'Unable to submit work.');
    } finally {
      setMutatingState(false);
    }
  };

  const handleReportBlocker = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!workspace?.id || !project || !user?.id || !role) return;
    setBlockerError(null);
    setMutatingState(true);
    try {
      const updated = await createProjectBlocker({
        workspaceId: workspace.id,
        projectId: project.id,
        actorUserId: user.id,
        actorRole: role,
        actorName: user.full_name,
        title: blockerTitle,
        description: blockerDescription,
        deliverableId: blockerDeliverableId || undefined,
      });
      setProject(updated);
      setBlockerDrawerOpen(false);
      setBlockerTitle('');
      setBlockerDescription('');
      setBlockerDeliverableId('');
      pushToast({ title: 'Blocker reported', description: 'The project team can now see this blocker.', variant: 'success' });
    } catch (err) {
      setBlockerError(err instanceof ProjectError ? err.message : 'Unable to report blocker.');
    } finally {
      setMutatingState(false);
    }
  };

  const handleResolveBlocker = async (blockerId: string) => {
    if (!workspace?.id || !project || !user?.id || !role) return;
    setMutatingState(true);
    try {
      const updated = await resolveProjectBlocker({
        workspaceId: workspace.id,
        projectId: project.id,
        blockerId,
        actorUserId: user.id,
        actorRole: role,
        actorName: user.full_name,
      });
      setProject(updated);
      pushToast({ title: 'Blocker resolved', description: 'The blocker has been marked as resolved.', variant: 'success' });
    } catch (err) {
      pushToast({
        title: 'Unable to resolve blocker',
        description: err instanceof ProjectError ? err.message : 'Please try again.',
        variant: 'error',
      });
    } finally {
      setMutatingState(false);
    }
  };

  const handleTeamSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!workspace?.id || !project || !user?.id || !role) return;
    setMutatingState(true);
    try {
      const updated = await updateProject({
        workspaceId: workspace.id,
        projectId: project.id,
        actorUserId: user.id,
        actorRole: role,
        actorName: user.full_name,
        assigned_member_ids: selectedTeamIds,
      });
      setProject(updated);
      hydrateForm(updated);
      setTeamDrawerOpen(false);
      pushToast({
        title: 'Team updated',
        description: 'Project team assignments saved.',
        variant: 'success',
      });
    } catch (err) {
      pushToast({
        title: 'Unable to update team',
        description: err instanceof ProjectError ? err.message : 'Please try again.',
        variant: 'error',
      });
    } finally {
      setMutatingState(false);
    }
  };

  const handleRemoveMember = async (memberId: string, memberName: string) => {
    if (!workspace?.id || !project || !user?.id || !role) return;
    try {
      const updated = await removeProjectMember({
        workspaceId: workspace.id,
        projectId: project.id,
        actorUserId: user.id,
        actorRole: role,
        actorName: user.full_name,
        memberId,
      });
      setProject(updated);
      hydrateForm(updated);
      pushToast({
        title: 'Member removed',
        description: `${memberName} was unassigned from ${project.name}.`,
        variant: 'info',
      });
    } catch (err) {
      pushToast({
        title: 'Unable to remove member',
        description: err instanceof ProjectError ? err.message : 'Please try again.',
        variant: 'error',
      });
    }
  };

  if (loading || workspaceLoading) {
    return <LoadingState label="Loading project details..." />;
  }

  if (error) {
    return (
      <div className="space-y-4">
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{role === 'Member' ? 'Back to my projects' : 'Back to projects'}</span>
        </Link>
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[var(--radius-card)] border border-[var(--color-error)]/30 bg-[var(--color-error-bg)] p-4 text-[14px] text-[var(--color-error-text)]"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="space-y-4">
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{role === 'Member' ? 'Back to my projects' : 'Back to projects'}</span>
        </Link>
        <EmptyState
          title="Project not found"
          description="This project does not exist or belongs to another workspace."
          action={
            <Button variant="outline" onClick={() => navigate('/projects')}>
              {role === 'Member' ? 'Return to my projects' : 'Return to projects'}
            </Button>
          }
        />
      </div>
    );
  }

  const overdue = isProjectOverdue(project);
  const isActive = project.is_active !== false;

  const tabs: Array<{ id: ProjectTab; label: string; count?: number }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'progress', label: 'Progress', count: project.deliverables.length },
    {
      id: 'resources',
      label: 'Files & Links',
      count: project.files.length + project.links.length,
    },
    { id: 'team', label: 'Team', count: project.assigned_members.length },
    ...(isOwner ? [{ id: 'activity' as const, label: 'Activity', count: project.activity.length }] : []),
  ];

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/projects"
          className="mb-3 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{role === 'Member' ? 'Back to my projects' : 'Back to projects'}</span>
        </Link>

        <PageHeader
          title={project.name}
          description={`Client: ${project.client_name}`}
          actions={
            <div className="flex flex-wrap items-center gap-2.5">
              <StatusBadge status={project.status} />
              {overdue && <StatusBadge status="Overdue" />}
              {!isActive && <Badge tone="neutral">Deactivated</Badge>}
              <Badge tone="primary">{project.progress}% complete</Badge>

              {isOwner && (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<Edit3 className="h-4 w-4" />}
                    onClick={() => setEditDrawerOpen(true)}
                  >
                    Edit project
                  </Button>

                  <DropdownMenu
                    triggerLabel="More project actions"
                    trigger={
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]">
                        <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                      </span>
                    }
                    items={[
                      {
                        id: 'toggle-active',
                        label: isActive ? 'Deactivate project' : 'Reactivate project',
                        icon: isActive ? (
                          <Archive className="h-4 w-4" />
                        ) : (
                          <RotateCcw className="h-4 w-4" />
                        ),
                        destructive: isActive,
                        onSelect: () => setDeactivateDrawerOpen(true),
                      },
                      ...(canDeleteProjects
                        ? [
                            {
                              id: 'delete',
                              label: 'Delete project',
                              icon: <Trash2 className="h-4 w-4" />,
                              destructive: true,
                              onSelect: () => setDeleteDrawerOpen(true),
                            },
                          ]
                        : []),
                    ]}
                  />
                </>
              )}
            </div>
          }
        />
      </div>

      {!isActive && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-control)] border border-[var(--color-warning)]/30 bg-[var(--color-warning-bg)] p-3.5 text-[13px] text-[var(--color-warning-text)]"
        >
          <span>
            This project is currently deactivated and excluded from active workspace views.
          </span>
          {isOwner && (
            <Button
              size="sm"
              variant="outline"
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
              onClick={() => void handleDeactivateToggle()}
            >
              Reactivate project
            </Button>
          )}
        </div>
      )}

      {!canEditPermittedFields && (
        <div
          role="status"
          className="rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] p-3.5 text-[13px] text-[var(--color-text-secondary)]"
        >
          Read-only view: Workspace Owners manage project details. You can update your deliverables in Progress.
        </div>
      )}

      {/* Project Tabs */}
      <div
        role="tablist"
        aria-label="Project sections"
        className="flex flex-wrap gap-1 border-b border-[var(--color-border)]"
      >
        {tabs.map((tab) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex min-h-[44px] items-center gap-2 border-b-2 px-4 text-[14px] font-semibold transition-colors cursor-pointer ${
                selected
                  ? 'border-[var(--color-primary)] text-[var(--color-primary)]'
                  : 'border-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span className="rounded-[var(--radius-pill)] bg-[var(--color-surface-secondary)] px-2 py-0.5 text-[11px] font-semibold text-[var(--color-text-secondary)]">
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Overview */}
      {activeTab === 'overview' && (
        <div role="tabpanel" className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <div>
                <CardTitle>Project overview</CardTitle>
                <CardDescription>
                  {isOwner
                    ? 'Workspace Owners can update all project fields, timeline, and progress.'
                    : role === 'Member'
                      ? 'Project details are read-only. Update your deliverables in the Progress tab.'
                      : 'Viewing project scope and delivery status.'}
                </CardDescription>
              </div>
            </CardHeader>

            <CardContent>
              <form onSubmit={handleSave} noValidate className="space-y-4">
                {saveError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-[var(--radius-control)] border border-[var(--color-error)]/30 bg-[var(--color-error-bg)] p-3 text-[13px] text-[var(--color-error-text)]"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{saveError}</span>
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Project name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    disabled={!isOwner}
                    required
                  />
                  <Input
                    label="Client name"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    disabled={!isOwner}
                    required
                  />
                </div>

                <Textarea
                  label="Description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  disabled={!canEditPermittedFields}
                />

                <div className="grid gap-4 sm:grid-cols-2">
                  <Select
                    label="Status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                    options={STATUS_OPTIONS}
                    disabled={!canEditPermittedFields}
                  />
                  <Input
                    label="Progress (%)"
                    type="number"
                    min={0}
                    max={100}
                    value={progress}
                    onChange={(e) => setProgress(e.target.value)}
                    disabled={!canEditPermittedFields || project.deliverables.length > 0}
                    helperText={project.deliverables.length > 0 ? 'Auto-calculated from approved deliverables.' : undefined}
                    required
                  />
                  <Input
                    label="Start date"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    disabled={!isOwner}
                  />
                  <Input
                    label="Due date"
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    disabled={!isOwner}
                    required
                  />
                </div>

                {canEditPermittedFields && (
                  <div className="flex justify-end pt-2">
                    <Button type="submit" loading={saving}>
                      Save changes
                    </Button>
                  </div>
                )}
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Summary &amp; Dates</CardTitle>
                <CardDescription>Schedule, completion, and team snapshot.</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between text-[13px]">
                  <span className="text-[var(--color-text-secondary)]">Completion</span>
                  <span className="font-semibold tabular-nums text-[var(--color-text-primary)]">
                    {project.progress}%
                  </span>
                </div>
                <div
                  className="h-2.5 overflow-hidden rounded-[var(--radius-pill)] bg-[var(--color-surface-secondary)]"
                  role="progressbar"
                  aria-valuenow={project.progress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Project completion"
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
              </div>

              <dl className="space-y-3 border-t border-[var(--color-border)] pt-4 text-[13px]">
                <div className="flex items-center justify-between gap-2">
                  <dt className="inline-flex items-center gap-1.5 text-[var(--color-text-secondary)]">
                    <Calendar className="h-4 w-4" aria-hidden="true" />
                    <span>Start date</span>
                  </dt>
                  <dd className="font-semibold text-[var(--color-text-primary)]">
                    {formatProjectDate(project.start_date)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="inline-flex items-center gap-1.5 text-[var(--color-text-secondary)]">
                    <Calendar className="h-4 w-4" aria-hidden="true" />
                    <span>Due date</span>
                  </dt>
                  <dd className="font-semibold text-[var(--color-text-primary)]">
                    {formatProjectDate(project.due_date)}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="inline-flex items-center gap-1.5 pt-0.5 text-[var(--color-text-secondary)]">
                    <Users className="h-4 w-4" aria-hidden="true" />
                    <span>Assigned team</span>
                  </dt>
                  <dd className="min-w-0 text-right">
                    {project.assigned_members.length > 0 ? (
                      <div className="space-y-1.5">
                        <div className="flex justify-end">
                          <MemberAvatarStack members={project.assigned_members} maxVisible={3} />
                        </div>
                        <p className="text-[12px] leading-5 text-[var(--color-text-primary)]">
                          {project.assigned_members.map((member) => member.full_name).join(', ')}
                        </p>
                      </div>
                    ) : (
                      <span className="text-[12px] text-[var(--color-text-muted)]">Unassigned</span>
                    )}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="inline-flex items-center gap-1.5 text-[var(--color-text-secondary)]">
                    <Clock className="h-4 w-4" aria-hidden="true" />
                    <span>Created</span>
                  </dt>
                  <dd className="text-[12px] text-[var(--color-text-secondary)]">
                    {formatProjectDate(project.created_at.slice(0, 10))}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="inline-flex items-center gap-1.5 text-[var(--color-text-secondary)]">
                    <Clock className="h-4 w-4" aria-hidden="true" />
                    <span>Last updated</span>
                  </dt>
                  <dd className="text-[12px] text-[var(--color-text-secondary)]">
                    {formatTimestamp(project.updated_at)}
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Tab 2: Progress */}
      {activeTab === 'progress' && (
        <div role="tabpanel" className="space-y-6">
          {(() => {
            const totalDeliverables = project.deliverables.length;
            const approvedDeliverables = project.deliverables.filter((d) => d.status === 'Approved').length;
            const submittedCount = project.deliverables.filter((d) => d.status === 'Submitted').length;
            const revisionCount = project.deliverables.filter((d) => d.status === 'Revision requested').length;
            const upcomingMilestones = [...project.milestones].filter((m) => m.status !== 'Completed').sort((a,b)=>a.target_date.localeCompare(b.target_date)).slice(0,3);
            const upcomingDeliverables = [...project.deliverables].filter((d) => d.status !== 'Approved' && d.due_date).sort((a,b)=>(a.due_date||'').localeCompare(b.due_date||'')).slice(0,3);
            const memberTitle = (userId: string) => assignees.find((a) => a.id === userId)?.job_title || (project.assigned_members.find((m) => m.user_id === userId)?.role === 'Owner' ? 'Workspace Owner' : 'Team Member');
            const deliverablesByMember = project.assigned_members.map((m) => ({ member: m, items: project.deliverables.filter((d) => d.assignee_user_id === m.user_id) }));
            const unassigned = project.deliverables.filter((d) => !project.assigned_members.some((m) => m.user_id === d.assignee_user_id));
            return (
              <>
                <div className={`grid grid-cols-1 gap-4 md:grid-cols-2 ${isOwner ? 'xl:grid-cols-4' : 'xl:grid-cols-3'}`}>
                  <Card><CardContent className="p-4"><p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-text-muted)]">Overall progress</p><div className="mt-2 flex items-end justify-between gap-3"><p className="text-[28px] font-semibold text-[var(--color-text-primary)]">{project.progress}%</p><Badge tone={healthTone(project.health)}>{project.health}</Badge></div><div className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--color-surface-secondary)]" role="progressbar" aria-valuenow={project.progress} aria-valuemin={0} aria-valuemax={100}><div className="h-full rounded-full bg-[var(--color-primary)]" style={{width: project.progress + '%'}} /></div><p className="mt-2 text-[12px] text-[var(--color-text-secondary)]">{approvedDeliverables} of {totalDeliverables} deliverables approved (auto-calculated)</p></CardContent></Card>
                  <Card><CardContent className="p-4"><p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-text-muted)]">Milestone status</p><div className="mt-3 space-y-2 text-[13px]"><div className="flex items-center justify-between"><span className="text-[var(--color-text-secondary)]">Completed</span><span className="font-semibold text-[var(--color-text-primary)]">{project.milestones.filter((m)=>m.status==='Completed').length}</span></div><div className="flex items-center justify-between"><span className="text-[var(--color-text-secondary)]">In progress</span><span className="font-semibold text-[var(--color-text-primary)]">{project.milestones.filter((m)=>m.status==='In progress').length}</span></div><div className="flex items-center justify-between"><span className="text-[var(--color-text-secondary)]">Not started</span><span className="font-semibold text-[var(--color-text-primary)]">{project.milestones.filter((m)=>m.status==='Not started').length}</span></div></div></CardContent></Card>
                  {isOwner && <Card><CardContent className="p-4"><p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-text-muted)]">Review queue</p><div className="mt-3 space-y-2 text-[13px]"><div className="flex items-center justify-between"><span className="text-[var(--color-text-secondary)]">Awaiting review</span><Badge tone={submittedCount>0?'primary':'neutral'}>{submittedCount}</Badge></div><div className="flex items-center justify-between"><span className="text-[var(--color-text-secondary)]">Revision requested</span><Badge tone={revisionCount>0?'warning':'neutral'}>{revisionCount}</Badge></div><div className="flex items-center justify-between"><span className="text-[var(--color-text-secondary)]">Approved</span><Badge tone="success">{approvedDeliverables}</Badge></div></div></CardContent></Card>}
                  <Card><CardContent className="p-4"><p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-text-muted)]">Upcoming deadlines</p><div className="mt-3 space-y-2">{upcomingMilestones.length === 0 && upcomingDeliverables.length === 0 ? <p className="text-[13px] text-[var(--color-text-muted)]">No upcoming deadlines.</p> : <>{upcomingMilestones.map((m)=>(<div key={m.id} className="flex items-center justify-between gap-2 text-[12px]"><span className="truncate text-[var(--color-text-secondary)]"><span className="font-medium text-[var(--color-text-primary)]">Milestone:</span> {m.name}</span><span className="shrink-0 text-[var(--color-text-muted)]">{formatShortDate(m.target_date)}</span></div>))}{upcomingDeliverables.slice(0, Math.max(0, 3 - upcomingMilestones.length)).map((d)=>(<div key={d.id} className="flex items-center justify-between gap-2 text-[12px]"><span className="truncate text-[var(--color-text-secondary)]"><span className="font-medium text-[var(--color-text-primary)]">Deliverable:</span> {d.title}</span><span className="shrink-0 text-[var(--color-text-muted)]">{formatShortDate(d.due_date || '')}</span></div>))}</>}</div></CardContent></Card>
                </div>

                <Card>
                  <CardHeader>
                    <div>
                      <CardTitle className="flex items-center gap-2"><Target className="h-4 w-4 text-[var(--color-primary)]" />Milestone tracker</CardTitle>
                      <CardDescription>Project phases, target dates, and completion status.</CardDescription>
                    </div>
                    {isOwner && <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreateMilestoneDrawer}>Add milestone</Button>}
                  </CardHeader>
                  <CardContent>
                    {project.milestones.length === 0 ? (
                      <EmptyState icon={<Target className="h-5 w-5" />} title="No milestones yet" description="Create milestones to organize deliverables and track phase progress." action={isOwner ? <Button size="sm" onClick={openCreateMilestoneDrawer}>Create milestone</Button> : undefined} />
                    ) : (
                      <div className="space-y-3">
                        {project.milestones.map((m) => {
                          const msDeliverables = project.deliverables.filter((d) => d.milestone_id === m.id);
                          const msApproved = msDeliverables.filter((d) => d.status === 'Approved').length;
                          const msPct = msDeliverables.length > 0 ? Math.round((msApproved / msDeliverables.length) * 100) : 0;
                          return (
                            <div key={m.id} className="rounded-[var(--radius-control)] border border-[var(--color-border)] p-4">
                              <div className="flex flex-wrap items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-2"><p className="text-[14px] font-semibold text-[var(--color-text-primary)]">{m.name}</p><Badge tone={milestoneTone(m.status)}>{m.status}</Badge></div>
                                  {m.description && <p className="mt-1 text-[13px] text-[var(--color-text-secondary)]">{m.description}</p>}
                                </div>
                                <div className="text-right text-[12px] text-[var(--color-text-secondary)]">
                                  <p className="inline-flex items-center gap-1"><Calendar className="h-3.5 w-3.5" />Due {formatProjectDate(m.target_date)}</p>
                                  <p className="mt-1">{msApproved}/{msDeliverables.length} deliverables approved</p>
                                </div>
                              </div>
                              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[var(--color-surface-secondary)]"><div className="h-full rounded-full bg-[var(--color-primary)]" style={{width: msPct + '%'}} /></div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <div>
                      <CardTitle className="flex items-center gap-2"><Users className="h-4 w-4 text-[var(--color-primary)]" />Team contributions</CardTitle>
                      <CardDescription>Assigned deliverables, completed work, and individual progress per member.</CardDescription>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {project.member_progress.length === 0 ? (
                      <EmptyState icon={<Users className="h-5 w-5" />} title="No contribution data yet" description="Assign team members and deliverables to track individual progress." />
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[640px] text-left text-[13px]">
                          <thead><tr className="border-b border-[var(--color-border)] text-[12px] uppercase tracking-[0.05em] text-[var(--color-text-muted)]"><th className="py-2 pr-3 font-semibold">Member</th><th className="py-2 pr-3 font-semibold">Title</th><th className="py-2 pr-3 font-semibold">Assigned</th><th className="py-2 pr-3 font-semibold">Completed</th><th className="py-2 font-semibold">Individual progress</th></tr></thead>
                          <tbody>
                            {project.member_progress.map((mp) => (
                              <tr key={mp.user_id} className="border-b border-[var(--color-border)] last:border-0">
                                <td className="py-3 pr-3"><div className="flex items-center gap-2.5"><span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-primary-subtle)] text-[11px] font-bold text-[var(--color-primary)]">{getMemberInitials(mp.full_name)}</span><span className="font-medium text-[var(--color-text-primary)]">{mp.full_name}</span></div></td>
                                <td className="py-3 pr-3 text-[var(--color-text-secondary)]">{memberTitle(mp.user_id)}</td>
                                <td className="py-3 pr-3 text-[var(--color-text-primary)]">{mp.assigned_deliverables}</td>
                                <td className="py-3 pr-3 text-[var(--color-text-primary)]">{mp.approved_deliverables}</td>
                                <td className="py-3"><div className="flex items-center gap-2"><div className="h-2 w-28 overflow-hidden rounded-full bg-[var(--color-surface-secondary)]"><div className="h-full rounded-full bg-[var(--color-primary)]" style={{width: mp.progress + '%'}} /></div><span className="font-medium text-[var(--color-text-primary)]">{mp.progress}%</span></div></td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <div>
                      <CardTitle className="flex items-center gap-2"><FileText className="h-4 w-4 text-[var(--color-primary)]" />Deliverables</CardTitle>
                      <CardDescription>Deliverables grouped by team member, with submission and review details.</CardDescription>
                    </div>
                    {isOwner && <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreateDeliverableDrawer} disabled={project.milestones.length === 0 || project.assigned_members.length === 0}>Assign deliverable</Button>}
                  </CardHeader>
                  <CardContent>
                    {project.deliverables.length === 0 ? (
                      <EmptyState icon={<FileText className="h-5 w-5" />} title="No deliverables yet" description="Create milestones, then assign deliverables to team members for review." action={isOwner && project.milestones.length > 0 && project.assigned_members.length > 0 ? <Button size="sm" onClick={openCreateDeliverableDrawer}>Assign deliverable</Button> : undefined} />
                    ) : (
                      <div className="space-y-5">
                        {deliverablesByMember.map(({ member, items }) => (
                          <div key={member.user_id} className="rounded-[var(--radius-control)] border border-[var(--color-border)]">
                            <div className="flex items-center justify-between gap-3 border-b border-[var(--color-border)] bg-[var(--color-surface-secondary)] px-4 py-3">
                              <div className="flex items-center gap-2.5"><span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-primary-subtle)] text-[11px] font-bold text-[var(--color-primary)]">{getMemberInitials(member.full_name)}</span><div><p className="text-[13px] font-semibold text-[var(--color-text-primary)]">{member.full_name}</p><p className="text-[11px] text-[var(--color-text-secondary)]">{memberTitle(member.user_id)}</p></div></div>
                              <div className="flex flex-wrap items-center justify-end gap-2">
                                {!isOwner && member.user_id === user?.id && <Badge tone="primary">Your work</Badge>}
                                {!isOwner && role === 'Member' && member.user_id !== user?.id && <Badge tone="neutral">Team deliverables</Badge>}
                                {isOwner && <Badge tone="neutral">{items.length} deliverable{items.length === 1 ? '' : 's'}</Badge>}
                              </div>
                            </div>
                            {items.length === 0 ? <p className="px-4 py-3 text-[13px] text-[var(--color-text-muted)]">No deliverables assigned yet.</p> : (
                              <div className="divide-y divide-[var(--color-border)]">
                                {items.map((d) => {
                                  const milestone = project.milestones.find((m) => m.id === d.milestone_id);
                                  return (
                                    <div key={d.id} className="px-4 py-3">
                                      <div className="flex flex-wrap items-start justify-between gap-3">
                                        <div className="min-w-0">
                                          <div className="flex flex-wrap items-center gap-2"><p className="text-[14px] font-medium text-[var(--color-text-primary)]">{d.title}</p><Badge tone={deliverableTone(d.status)}>{d.status}</Badge></div>
                                          <p className="mt-1 text-[12px] text-[var(--color-text-secondary)]">{milestone ? 'Milestone: ' + milestone.name : 'Milestone: —'}{d.due_date ? ' • Due ' + formatProjectDate(d.due_date) : ''}</p>
                                          {d.description && <p className="mt-1 text-[13px] text-[var(--color-text-secondary)]">{d.description}</p>}
                                        </div>
                                        <div className="flex flex-wrap items-center gap-2">
                                          {d.latest_submission?.url && <a href={d.latest_submission.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-[var(--radius-control)] border border-[var(--color-border)] px-2.5 py-1.5 text-[12px] font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)]"><ExternalLink className="h-3.5 w-3.5" />Open submission</a>}
                                          {isOwner && d.status === 'Submitted' && (
                                            <Button size="sm" variant="outline" onClick={() => openReviewDrawer(d)}>Review</Button>
                                          )}
                                        </div>
                                      </div>
                                      {!isOwner && role === 'Member' && d.assignee_user_id === user?.id && (
                                        <div className="mt-3 flex flex-wrap items-end gap-3 rounded-[var(--radius-control)] bg-[var(--color-surface-secondary)] p-3">
                                          {d.status === 'Not started' || d.status === 'In progress' ? (
                                            <div className="w-full max-w-[220px]">
                                              <Select
                                                label="Your status"
                                                value={d.status}
                                                onChange={(event) => void handleDeliverableStatusChange(d, event.target.value as 'Not started' | 'In progress')}
                                                options={[
                                                  { value: 'Not started', label: 'Not started' },
                                                  { value: 'In progress', label: 'In progress' },
                                                ]}
                                                disabled={mutatingState}
                                              />
                                            </div>
                                          ) : (
                                            <p className="mr-auto text-[12px] text-[var(--color-text-secondary)]">
                                              {d.status === 'Submitted' ? 'Your work is awaiting owner review.' : d.status === 'Revision requested' ? 'Update your work and submit a revision.' : 'This deliverable has been approved.'}
                                            </p>
                                          )}
                                          {(d.status === 'Not started' || d.status === 'In progress' || d.status === 'Revision requested') && (
                                            <Button size="sm" onClick={() => openSubmissionDrawer(d)}>
                                              {d.status === 'Revision requested' ? 'Resubmit work' : 'Submit work'}
                                            </Button>
                                          )}
                                        </div>
                                      )}
                                      <div className="mt-2 grid gap-2 text-[12px] text-[var(--color-text-secondary)] sm:grid-cols-2">
                                        <div className="rounded-[var(--radius-control)] bg-[var(--color-surface-secondary)] px-3 py-2"><p className="font-medium text-[var(--color-text-primary)]">Submission</p>{d.latest_submission ? <p className="mt-1">{d.latest_submission.name} ({d.latest_submission.type}) • {formatTimestamp(d.latest_submission.submitted_at)}{d.latest_submission.note ? ' — ' + d.latest_submission.note : ''}</p> : <p className="mt-1 text-[var(--color-text-muted)]">No submission yet.</p>}</div>
                                        <div className="rounded-[var(--radius-control)] bg-[var(--color-surface-secondary)] px-3 py-2"><p className="font-medium text-[var(--color-text-primary)]">Latest review</p>{d.latest_review ? <p className="mt-1"><span className="font-medium">{d.latest_review.decision}</span> by {d.latest_review.reviewer_name} • {formatTimestamp(d.latest_review.created_at)}{d.latest_review.comment ? ' — "' + d.latest_review.comment + '"' : ''}</p> : <p className="mt-1 text-[var(--color-text-muted)]">Not reviewed yet.</p>}</div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        ))}
                        {unassigned.length > 0 && <div className="rounded-[var(--radius-control)] border border-[var(--color-warning)]/30 bg-[var(--color-warning-bg)] p-3 text-[13px] text-[var(--color-warning-text)]">{unassigned.length} deliverable(s) have an assignee who is no longer in the project team.</div>}
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <div>
                      <CardTitle className="flex items-center gap-2"><ShieldAlert className="h-4 w-4 text-[var(--color-warning)]" />Blockers</CardTitle>
                      <CardDescription>Shared project risks and their resolution status.</CardDescription>
                    </div>
                    {role && <Button size="sm" variant="outline" onClick={() => { setBlockerError(null); setBlockerDrawerOpen(true); }}>Report blocker</Button>}
                  </CardHeader>
                  <CardContent>
                    {(project.blockers || []).length === 0 ? (
                      <EmptyState icon={<CheckCircle2 className="h-5 w-5" />} title="No blockers reported" description="Report anything preventing progress so the project team can help resolve it." />
                    ) : (
                      <div className="space-y-3">
                        {project.blockers.map((b) => (
                          <div key={b.id} className="rounded-[var(--radius-control)] border border-[var(--color-border)] p-4">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div>
                                <div className="flex flex-wrap items-center gap-2"><p className="text-[14px] font-medium text-[var(--color-text-primary)]">{b.title}</p><Badge tone={b.status === 'Resolved' ? 'success' : 'warning'}>{b.status}</Badge></div>
                                <p className="mt-1 text-[13px] text-[var(--color-text-secondary)]">{b.description}</p>
                                <p className="mt-2 text-[12px] text-[var(--color-text-muted)]">Reported by {b.reported_by_name} • {formatTimestamp(b.created_at)}{b.resolved_at ? ' • Resolved by ' + (b.resolved_by_name || 'Workspace Owner') + ' ' + formatTimestamp(b.resolved_at) : ''}</p>
                                {b.deliverable_id && <p className="mt-1 text-[12px] text-[var(--color-text-secondary)]">Deliverable: {project.deliverables.find((item) => item.id === b.deliverable_id)?.title || 'Removed deliverable'}</p>}
                              </div>
                              {isOwner && b.status === 'Open' && <Button size="sm" variant="outline" disabled={mutatingState} onClick={() => void handleResolveBlocker(b.id)}>Mark resolved</Button>}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </>
            );
          })()}
        </div>
      )}

      {/* Tab 3: Files & Links */}
      {activeTab === 'resources' && (
        <div role="tabpanel" className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Files Card */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Project files ({project.files.length})</CardTitle>
                <CardDescription>Documents, briefs, and deliverable packages.</CardDescription>
              </div>
              {isOwner && project.files.length > 0 && (
                <Button
                  size="sm"
                  leftIcon={<Plus className="h-4 w-4" />}
                  onClick={openAddFileDrawer}
                >
                  Add file
                </Button>
              )}
            </CardHeader>

            <CardContent>
              {project.files.length === 0 ? (
                <EmptyState
                  icon={<FolderOpen className="h-5 w-5" />}
                  title="No files attached"
                  description="Upload or attach project briefs, assets, and documents."
                  action={
                    isOwner ? (
                      <Button size="sm" onClick={openAddFileDrawer}>
                        Add file
                      </Button>
                    ) : undefined
                  }
                />
              ) : (
                <ul className="divide-y divide-[var(--color-border)]">
                  {project.files.map((file) => (
                    <li
                      key={file.id}
                      className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-[var(--color-primary-subtle)] text-[var(--color-primary)]">
                          <FileText className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate text-[14px] font-semibold text-[var(--color-text-primary)]">
                              {file.name}
                            </p>
                            <Badge tone="neutral">{file.file_type}</Badge>
                          </div>
                          <p className="mt-0.5 text-[12px] text-[var(--color-text-secondary)]">
                            {file.size_label ? `${file.size_label} • ` : ''}
                            Uploaded by {file.uploaded_by} on{' '}
                            {formatProjectDate(file.uploaded_at.slice(0, 10))}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <a
                          href={file.url ?? '#'}
                          download={file.name}
                          onClick={(e) => {
                            if (!file.url) {
                              e.preventDefault();
                              pushToast({
                                title: 'Download simulated',
                                description: `Prepared ${file.name} (${file.file_type}) in local preview.`,
                                variant: 'info',
                              });
                            }
                          }}
                          aria-label={`Download ${file.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-xs)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]"
                        >
                          <Download className="h-4 w-4" aria-hidden="true" />
                        </a>
                        {isOwner && (
                          <>
                            <button
                              type="button"
                              aria-label={`Edit ${file.name}`}
                              onClick={() => openEditFileDrawer(file)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-xs)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] cursor-pointer"
                            >
                              <Edit3 className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Remove ${file.name}`}
                              onClick={() => void handleRemoveFile(file)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-xs)] text-[var(--color-error-text)] hover:bg-[var(--color-error-bg)] cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* External Links Card */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle>External links ({project.links.length})</CardTitle>
                <CardDescription>Figma files, staging previews, and client docs.</CardDescription>
              </div>
              {isOwner && project.links.length > 0 && (
                <Button
                  size="sm"
                  leftIcon={<Plus className="h-4 w-4" />}
                  onClick={openAddLinkDrawer}
                >
                  Add link
                </Button>
              )}
            </CardHeader>

            <CardContent>
              {project.links.length === 0 ? (
                <EmptyState
                  icon={<Link2 className="h-5 w-5" />}
                  title="No links added"
                  description="Save external resources like Figma boards or staging URLs."
                  action={
                    isOwner ? (
                      <Button size="sm" onClick={openAddLinkDrawer}>
                        Add link
                      </Button>
                    ) : undefined
                  }
                />
              ) : (
                <ul className="divide-y divide-[var(--color-border)]">
                  {project.links.map((link) => (
                    <li
                      key={link.id}
                      className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-[var(--color-accent-subtle)] text-[var(--color-accent-foreground)]">
                          <Link2 className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <a
                              href={link.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 truncate text-[14px] font-semibold text-[var(--color-primary)] hover:underline"
                            >
                              <span>{link.title}</span>
                              <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            </a>
                            {link.category && <Badge tone="neutral">{link.category}</Badge>}
                          </div>
                          <p className="mt-0.5 truncate text-[12px] text-[var(--color-text-secondary)]">
                            {link.url} &bull; Added by {link.added_by}
                          </p>
                        </div>
                      </div>

                      {isOwner && (
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            aria-label={`Edit ${link.title}`}
                            onClick={() => openEditLinkDrawer(link)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-xs)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] cursor-pointer"
                          >
                            <Edit3 className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Remove ${link.title}`}
                            onClick={() => void handleRemoveLink(link)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-xs)] text-[var(--color-error-text)] hover:bg-[var(--color-error-bg)] cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Tab 3: Team */}
      {activeTab === 'team' && (
        <Card role="tabpanel">
          <CardHeader>
            <div>
              <CardTitle>Assigned team members ({project.assigned_members.length})</CardTitle>
              <CardDescription>
                Team members assigned to collaborate on this project.
              </CardDescription>
            </div>
            {isOwner && project.assigned_members.length > 0 && (
              <Button
                size="sm"
                leftIcon={<UserPlus className="h-4 w-4" />}
                onClick={openTeamDrawer}
              >
                Manage assignments
              </Button>
            )}
          </CardHeader>

          <CardContent>
            {project.assigned_members.length === 0 ? (
              <EmptyState
                icon={<Users className="h-5 w-5" />}
                title="No team members assigned"
                description="Assign workspace owners or team members to collaborate on this project."
                action={
                  isOwner ? (
                    <Button size="sm" onClick={openTeamDrawer}>
                      Assign team members
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              <ul className="divide-y divide-[var(--color-border)]">
                {project.assigned_members.map((member) => (
                  <li
                    key={member.user_id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary-subtle)] text-[12px] font-bold text-[var(--color-primary)]"
                        aria-hidden="true"
                      >
                        {getMemberInitials(member.full_name)}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-[14px] font-semibold text-[var(--color-text-primary)]">
                            {member.full_name}
                          </p>
                          <Badge tone={member.role === 'Owner' ? 'primary' : 'neutral'}>
                            {member.role}
                          </Badge>
                        </div>
                        <p className="text-[12px] text-[var(--color-text-secondary)]">
                          {assignees.find((assignee) => assignee.id === member.user_id)?.job_title ||
                            (member.role === 'Owner' ? 'Workspace Owner' : 'Team Member')}
                          {' • '}{member.email} &bull; Assigned{' '}
                          {formatProjectDate(member.assigned_at.slice(0, 10))}
                        </p>
                      </div>
                    </div>

                    {isOwner && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => void handleRemoveMember(member.user_id, member.full_name)}
                        aria-label={`Remove ${member.full_name} from project`}
                        className="text-[var(--color-error-text)] hover:bg-[var(--color-error-bg)]"
                      >
                        Remove
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {/* Tab 4: Activity */}
      {isOwner && activeTab === 'activity' && (
        <Card role="tabpanel">
          <CardHeader>
            <div>
              <CardTitle>Activity history</CardTitle>
              <CardDescription>
                Shared record of project changes, submissions, feedback, reviews, and blockers.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {project.activity.length === 0 ? (
              <EmptyState
                icon={<Activity className="h-5 w-5" />}
                title="No activity recorded yet"
                description="Project changes and updates will appear here chronologically."
              />
            ) : (
              <ol className="space-y-4">
                {project.activity.map((entry) => (
                  <li key={entry.id} className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--color-surface-secondary)] text-[var(--color-primary)]">
                      <Activity className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1 border-b border-[var(--color-border)] pb-3 last:border-b-0 last:pb-0">
                      <p className="text-[14px] font-medium text-[var(--color-text-primary)]">
                        {entry.message}
                      </p>
                      <p className="mt-0.5 text-[12px] text-[var(--color-text-secondary)]">
                        {entry.actor_name} &bull; {formatTimestamp(entry.created_at)}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>
      )}

      {/* Edit project right-side drawer */}
      {workspace?.id && role && isOwner && (
        <ProjectFormDrawer
          open={editDrawerOpen}
          onClose={() => setEditDrawerOpen(false)}
          mode="edit"
          project={project}
          workspaceId={workspace.id}
          actorUserId={user?.id}
          actorRole={role}
          actorName={user?.full_name}
          assignees={assignees}
          onSaved={(updated) => {
            setProject(updated);
            hydrateForm(updated);
            setEditDrawerOpen(false);
            pushToast({
              title: 'Project updated',
              description: `${updated.name} changes have been saved.`,
              variant: 'success',
            });
          }}
        />
      )}

      {/* Create Milestone drawer */}
      <Drawer
        open={milestoneDrawerOpen}
        onClose={() => setMilestoneDrawerOpen(false)}
        title="Create milestone"
        description={`Define a project phase for ${project.name}.`}
        footer={
          <>
            <Button variant="outline" onClick={() => setMilestoneDrawerOpen(false)} disabled={mutatingState}>Cancel</Button>
            <Button type="submit" form="milestone-create-form" loading={mutatingState}>Create milestone</Button>
          </>
        }
      >
        <form
          id="milestone-create-form"
          className="space-y-4"
          noValidate
          onSubmit={async (e) => {
            e.preventDefault();
            if (!workspace?.id || !user || !role) return;
            setMilestoneError(null);
            setMutatingState(true);
            try {
              const updated = await createProjectMilestone({
                workspaceId: workspace.id,
                projectId: project.id,
                actorUserId: user.id,
                actorRole: role,
                actorName: user.full_name,
                name: milestoneName,
                description: milestoneDescription,
                target_date: milestoneTargetDate,
              });
              setProject(updated);
              setMilestoneDrawerOpen(false);
              setMilestoneName('');
              setMilestoneDescription('');
              setMilestoneTargetDate('');
              pushToast({ title: 'Milestone created', description: `${milestoneName.trim()} was added.`, variant: 'success' });
            } catch (err) {
              setMilestoneError(err instanceof ProjectError ? err.message : 'Unable to create milestone.');
            } finally {
              setMutatingState(false);
            }
          }}
        >
          {milestoneError && <div role="alert" className="rounded-[var(--radius-control)] border border-[var(--color-error)]/30 bg-[var(--color-error-bg)] p-3 text-[13px] text-[var(--color-error-text)]">{milestoneError}</div>}
          <Input label="Milestone name" value={milestoneName} onChange={(e) => setMilestoneName(e.target.value)} required />
          <Textarea label="Description" value={milestoneDescription} onChange={(e) => setMilestoneDescription(e.target.value)} rows={3} />
          <Input label="Target date" type="date" value={milestoneTargetDate} onChange={(e) => setMilestoneTargetDate(e.target.value)} required />
        </form>
      </Drawer>

      {/* Create Deliverable drawer */}
      <Drawer
        open={deliverableDrawerOpen}
        onClose={() => setDeliverableDrawerOpen(false)}
        title="Assign deliverable"
        description="Create a deliverable and assign it to one project team member."
        footer={
          <>
            <Button variant="outline" onClick={() => setDeliverableDrawerOpen(false)} disabled={mutatingState}>Cancel</Button>
            <Button type="submit" form="deliverable-create-form" loading={mutatingState}>Create deliverable</Button>
          </>
        }
      >
        <form
          id="deliverable-create-form"
          className="space-y-4"
          noValidate
          onSubmit={async (e) => {
            e.preventDefault();
            if (!workspace?.id || !user || !role) return;
            setDeliverableError(null);
            setMutatingState(true);
            try {
              const updated = await createProjectDeliverable({
                workspaceId: workspace.id,
                projectId: project.id,
                actorUserId: user.id,
                actorRole: role,
                actorName: user.full_name,
                milestoneId: deliverableMilestoneId,
                title: deliverableTitle,
                description: deliverableDescription,
                assignee_user_id: deliverableAssigneeId,
                due_date: deliverableDueDate || undefined,
              });
              setProject(updated);
              setDeliverableDrawerOpen(false);
              setDeliverableTitle('');
              setDeliverableDescription('');
              setDeliverableMilestoneId('');
              setDeliverableAssigneeId('');
              setDeliverableDueDate('');
              pushToast({ title: 'Deliverable created', description: 'Deliverable assigned and visible in Progress.', variant: 'success' });
            } catch (err) {
              setDeliverableError(err instanceof ProjectError ? err.message : 'Unable to create deliverable.');
            } finally {
              setMutatingState(false);
            }
          }}
        >
          {deliverableError && <div role="alert" className="rounded-[var(--radius-control)] border border-[var(--color-error)]/30 bg-[var(--color-error-bg)] p-3 text-[13px] text-[var(--color-error-text)]">{deliverableError}</div>}
          <Input label="Deliverable title" value={deliverableTitle} onChange={(e) => setDeliverableTitle(e.target.value)} required />
          <Textarea label="Description" value={deliverableDescription} onChange={(e) => setDeliverableDescription(e.target.value)} rows={3} />
          <Select label="Milestone" value={deliverableMilestoneId} onChange={(e) => setDeliverableMilestoneId(e.target.value)} placeholder="Select milestone" options={project.milestones.map((m) => ({ value: m.id, label: `${m.name} (${formatProjectDate(m.target_date)})` }))} required />
          <Select label="Assigned member" value={deliverableAssigneeId} onChange={(e) => setDeliverableAssigneeId(e.target.value)} placeholder="Select team member" options={project.assigned_members.map((m) => ({ value: m.user_id, label: `${m.full_name} (${m.role})` }))} required />
          <Input label="Due date (optional)" type="date" value={deliverableDueDate} onChange={(e) => setDeliverableDueDate(e.target.value)} />
          {project.milestones.length === 0 && <p className="text-[12px] text-[var(--color-warning-text)]">Create a milestone first before assigning deliverables.</p>}
          {project.assigned_members.length === 0 && <p className="text-[12px] text-[var(--color-warning-text)]">Assign team members to this project before creating deliverables.</p>}
        </form>
      </Drawer>

      {/* Review deliverable drawer */}
      {isOwner && <Drawer
        open={reviewDrawerOpen}
        onClose={() => { if (!reviewSubmitting) { setReviewDrawerOpen(false); setReviewingDeliverable(null); setReviewComment(''); setReviewError(null); } }}
        title={reviewingDeliverable ? `Review: ${reviewingDeliverable.title}` : 'Review deliverable'}
        description="Approve submitted work or request a revision with feedback."
        footer={
          <>
            <Button variant="outline" onClick={() => { setReviewDrawerOpen(false); setReviewingDeliverable(null); setReviewComment(''); setReviewError(null); }} disabled={!!reviewSubmitting}>Close</Button>
            <Button variant="outline" loading={reviewSubmitting === 'revision'} disabled={!reviewingDeliverable || !!reviewSubmitting} onClick={async () => { if (!workspace?.id || !user || !role || !reviewingDeliverable) return; setReviewError(null); setReviewSubmitting('revision'); try { const updated = await reviewDeliverable({ workspaceId: workspace.id, projectId: project.id, deliverableId: reviewingDeliverable.id, actorUserId: user.id, actorRole: role, actorName: user.full_name, decision: 'Revision requested', comment: reviewComment }); setProject(updated); setReviewDrawerOpen(false); setReviewingDeliverable(null); setReviewComment(''); pushToast({ title: 'Revision requested', description: 'Your comment was saved for the assignee.', variant: 'warning' }); } catch (err) { setReviewError(err instanceof ProjectError ? err.message : 'Unable to request revision.'); } finally { setReviewSubmitting(null); } }}>Request revision</Button>
            <Button loading={reviewSubmitting === 'approve'} disabled={!reviewingDeliverable || !!reviewSubmitting} onClick={async () => { if (!workspace?.id || !user || !role || !reviewingDeliverable) return; setReviewError(null); setReviewSubmitting('approve'); try { const updated = await reviewDeliverable({ workspaceId: workspace.id, projectId: project.id, deliverableId: reviewingDeliverable.id, actorUserId: user.id, actorRole: role, actorName: user.full_name, decision: 'Approved', comment: reviewComment }); setProject(updated); setReviewDrawerOpen(false); setReviewingDeliverable(null); setReviewComment(''); pushToast({ title: 'Deliverable approved', description: 'Overall progress recalculated automatically.', variant: 'success' }); } catch (err) { setReviewError(err instanceof ProjectError ? err.message : 'Unable to approve deliverable.'); } finally { setReviewSubmitting(null); } }}>Approve</Button>
          </>
        }
      >
        {reviewingDeliverable && (
          <div className="space-y-4">
            {reviewError && <div role="alert" className="rounded-[var(--radius-control)] border border-[var(--color-error)]/30 bg-[var(--color-error-bg)] p-3 text-[13px] text-[var(--color-error-text)]">{reviewError}</div>}
            <div className="rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] p-3 text-[13px]">
              <div className="flex flex-wrap items-center gap-2"><Badge tone={deliverableTone(reviewingDeliverable.status)}>{reviewingDeliverable.status}</Badge><span className="text-[var(--color-text-secondary)]">Assignee: <span className="font-medium text-[var(--color-text-primary)]">{reviewingDeliverable.assignee_name}</span></span></div>
              <p className="mt-2 text-[var(--color-text-secondary)]">{reviewingDeliverable.description || 'No description provided.'}</p>
            </div>
            <div>
              <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-text-muted)]">Latest submission</p>
              {reviewingDeliverable.latest_submission ? (
                <div className="mt-2 rounded-[var(--radius-control)] border border-[var(--color-border)] p-3">
                  <p className="text-[14px] font-medium text-[var(--color-text-primary)]">{reviewingDeliverable.latest_submission.name}</p>
                  <p className="mt-1 text-[12px] text-[var(--color-text-secondary)]">{reviewingDeliverable.latest_submission.type === 'link' ? 'Link' : 'File'} • {formatTimestamp(reviewingDeliverable.latest_submission.submitted_at)} by {reviewingDeliverable.latest_submission.submitted_by_name}</p>
                  {reviewingDeliverable.latest_submission.url && <a href={reviewingDeliverable.latest_submission.url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-[13px] font-medium text-[var(--color-primary)] hover:underline"><ExternalLink className="h-3.5 w-3.5" />Open submission</a>}
                  {reviewingDeliverable.latest_submission.note && <p className="mt-2 text-[13px] text-[var(--color-text-secondary)]">Note: {reviewingDeliverable.latest_submission.note}</p>}
                </div>
              ) : <p className="mt-2 text-[13px] text-[var(--color-text-muted)]">No submission yet.</p>}
            </div>
            <Textarea label="Review comment" placeholder="Add feedback for the team member (required for revision requests)" value={reviewComment} onChange={(e) => setReviewComment(e.target.value)} rows={4} />
          </div>
        )}
      </Drawer>}

      <Drawer
        open={submissionDrawerOpen}
        onClose={() => {
          if (!mutatingState) {
            setSubmissionDrawerOpen(false);
            setSubmittingDeliverable(null);
          }
        }}
        title={submittingDeliverable?.status === 'Revision requested' ? 'Resubmit deliverable' : 'Submit deliverable'}
        description={`Submit work for ${submittingDeliverable?.title || 'your deliverable'} for Workspace Owner review.`}
        footer={
          <>
            <Button variant="outline" onClick={() => setSubmissionDrawerOpen(false)} disabled={mutatingState}>Cancel</Button>
            <Button type="submit" form="deliverable-submission-form" loading={mutatingState}>Submit for review</Button>
          </>
        }
      >
        <form id="deliverable-submission-form" className="space-y-4" noValidate onSubmit={handleSubmitDeliverable}>
          {submissionError && <div role="alert" className="rounded-[var(--radius-control)] border border-[var(--color-error)]/30 bg-[var(--color-error-bg)] p-3 text-[13px] text-[var(--color-error-text)]">{submissionError}</div>}
          <Select
            label="Submission type"
            value={submissionType}
            onChange={(event) => setSubmissionType(event.target.value as 'file' | 'link')}
            options={[
              { value: 'file', label: 'File reference' },
              { value: 'link', label: 'Link' },
            ]}
          />
          {submissionType === 'file' && (
            <div>
              <label htmlFor="deliverable-file-picker" className="mb-1.5 block text-[14px] font-medium text-[var(--color-text-primary)]">
                Choose file
              </label>
              <input
                id="deliverable-file-picker"
                type="file"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) setSubmissionName(file.name);
                }}
                className="block w-full text-[13px] text-[var(--color-text-secondary)] file:mr-3 file:rounded-[var(--radius-xs)] file:border file:border-[var(--color-border)] file:bg-[var(--color-surface-secondary)] file:px-3 file:py-1.5 file:text-[13px] file:font-semibold file:text-[var(--color-text-primary)]"
              />
            </div>
          )}
          <Input
            label={submissionType === 'file' ? 'File name or reference' : 'Link title'}
            value={submissionName}
            onChange={(event) => setSubmissionName(event.target.value)}
            placeholder={submissionType === 'file' ? 'e.g. Homepage wireframes.pdf' : 'e.g. Figma prototype'}
            required
          />
          <Input
            label={submissionType === 'link' ? 'Submission URL' : 'Share URL (optional)'}
            type="url"
            value={submissionUrl}
            onChange={(event) => setSubmissionUrl(event.target.value)}
            placeholder="https://"
            required={submissionType === 'link'}
            helperText={submissionType === 'file' ? 'Add a share link if the file is stored in your team drive.' : undefined}
          />
          <Textarea label="Note (optional)" value={submissionNote} onChange={(event) => setSubmissionNote(event.target.value)} rows={3} />
          <p className="text-[12px] text-[var(--color-text-muted)]">ClientFlow records the file reference or link; keep the actual file in your team’s file-sharing tool.</p>
        </form>
      </Drawer>

      <Drawer
        open={blockerDrawerOpen}
        onClose={() => {
          if (!mutatingState) setBlockerDrawerOpen(false);
        }}
        title="Report a blocker"
        description="Describe what is preventing progress so the project team can help."
        footer={
          <>
            <Button variant="outline" onClick={() => setBlockerDrawerOpen(false)} disabled={mutatingState}>Cancel</Button>
            <Button type="submit" form="project-blocker-form" loading={mutatingState}>Report blocker</Button>
          </>
        }
      >
        <form id="project-blocker-form" className="space-y-4" noValidate onSubmit={handleReportBlocker}>
          {blockerError && <div role="alert" className="rounded-[var(--radius-control)] border border-[var(--color-error)]/30 bg-[var(--color-error-bg)] p-3 text-[13px] text-[var(--color-error-text)]">{blockerError}</div>}
          <Input label="What is blocked?" value={blockerTitle} onChange={(event) => setBlockerTitle(event.target.value)} required />
          <Textarea label="Details" value={blockerDescription} onChange={(event) => setBlockerDescription(event.target.value)} rows={4} required />
          <Select
            label="Related deliverable (optional)"
            value={blockerDeliverableId}
            onChange={(event) => setBlockerDeliverableId(event.target.value)}
            options={[
              { value: '', label: 'Project-wide blocker' },
              ...project.deliverables
                .filter((deliverable) => isOwner || deliverable.assignee_user_id === user?.id)
                .map((deliverable) => ({ value: deliverable.id, label: deliverable.title })),
            ]}
          />
        </form>
      </Drawer>

      {/* Add / Edit File drawer */}
      <Drawer
        open={fileDrawerOpen}
        onClose={() => setFileDrawerOpen(false)}
        title={editingFile ? 'Edit file details' : 'Add project file'}
        description="Attach a document or upload file metadata to this project."
        footer={
          <>
            <Button variant="outline" onClick={() => setFileDrawerOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="project-file-form">
              {editingFile ? 'Save file' : 'Add file'}
            </Button>
          </>
        }
      >
        <form id="project-file-form" onSubmit={handleFileSubmit} noValidate className="space-y-4">
          {fileError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-[var(--radius-control)] border border-[var(--color-error)]/30 bg-[var(--color-error-bg)] p-3 text-[13px] text-[var(--color-error-text)]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{fileError}</span>
            </div>
          )}

          {!editingFile && (
            <div>
              <label
                htmlFor="file-picker"
                className="mb-1.5 block text-[14px] font-medium text-[var(--color-text-primary)]"
              >
                Choose file (optional)
              </label>
              <input
                id="file-picker"
                type="file"
                onChange={(e) => {
                  const picked = e.target.files?.[0];
                  if (!picked) return;
                  setFileName(picked.name);
                  const ext = picked.name.split('.').pop()?.toUpperCase() || 'FILE';
                  setFileType(ext);
                  const mb = (picked.size / (1024 * 1024)).toFixed(2);
                  setFileSize(`${mb === '0.00' ? '0.01' : mb} MB`);
                }}
                className="block w-full text-[13px] text-[var(--color-text-secondary)] file:mr-3 file:rounded-[var(--radius-xs)] file:border file:border-[var(--color-border)] file:bg-[var(--color-surface-secondary)] file:px-3 file:py-1.5 file:text-[13px] file:font-semibold file:text-[var(--color-text-primary)]"
              />
            </div>
          )}

          <Input
            label="File name"
            placeholder="e.g. Campaign-Creative-Brief.pdf"
            value={fileName}
            onChange={(e) => setFileName(e.target.value)}
            required
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="File type"
              placeholder="PDF, ZIP, FIG"
              value={fileType}
              onChange={(e) => setFileType(e.target.value)}
            />
            <Input
              label="File size"
              placeholder="e.g. 2.4 MB"
              value={fileSize}
              onChange={(e) => setFileSize(e.target.value)}
            />
          </div>

          <Input
            label="Download URL (optional)"
            placeholder="https://..."
            value={fileUrl}
            onChange={(e) => setFileUrl(e.target.value)}
          />
        </form>
      </Drawer>

      {/* Add / Edit Link drawer */}
      <Drawer
        open={linkDrawerOpen}
        onClose={() => setLinkDrawerOpen(false)}
        title={editingLink ? 'Edit link' : 'Add external link'}
        description="Save a link to Figma, Google Docs, or staging previews."
        footer={
          <>
            <Button variant="outline" onClick={() => setLinkDrawerOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="project-link-form">
              {editingLink ? 'Save link' : 'Add link'}
            </Button>
          </>
        }
      >
        <form id="project-link-form" onSubmit={handleLinkSubmit} noValidate className="space-y-4">
          {linkError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-[var(--radius-control)] border border-[var(--color-error)]/30 bg-[var(--color-error-bg)] p-3 text-[13px] text-[var(--color-error-text)]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{linkError}</span>
            </div>
          )}

          <Input
            label="Link title"
            placeholder="e.g. Figma Design System"
            value={linkTitle}
            onChange={(e) => setLinkTitle(e.target.value)}
            required
          />

          <Input
            label="URL"
            type="url"
            placeholder="https://www.figma.com/file/..."
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            required
          />

          <Input
            label="Category"
            placeholder="Design, Brief, Staging"
            value={linkCategory}
            onChange={(e) => setLinkCategory(e.target.value)}
          />
        </form>
      </Drawer>

      {/* Manage Team Assignments drawer */}
      <Drawer
        open={teamDrawerOpen}
        onClose={() => setTeamDrawerOpen(false)}
        title="Assign team members"
        description={`Select workspace members assigned to "${project.name}".`}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setTeamDrawerOpen(false)}
              disabled={mutatingState}
            >
              Cancel
            </Button>
            <Button type="submit" form="project-team-form" loading={mutatingState}>
              Save team
            </Button>
          </>
        }
      >
        <form id="project-team-form" onSubmit={handleTeamSave} className="space-y-2">
          {assignees.map((member) => (
            <Checkbox
              key={member.id}
              label={member.full_name}
              description={`${member.email} • ${member.role}`}
              checked={selectedTeamIds.includes(member.id)}
              onChange={() =>
                setSelectedTeamIds((prev) =>
                  prev.includes(member.id)
                    ? prev.filter((id) => id !== member.id)
                    : [...prev, member.id]
                )
              }
            />
          ))}
        </form>
      </Drawer>

      {/* Deactivate / Reactivate confirmation drawer */}
      <Drawer
        open={deactivateDrawerOpen}
        onClose={() => setDeactivateDrawerOpen(false)}
        title={isActive ? 'Deactivate project' : 'Reactivate project'}
        description={
          isActive
            ? `Archive "${project.name}" from active workspace projects.`
            : `Restore "${project.name}" to active workspace projects.`
        }
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setDeactivateDrawerOpen(false)}
              disabled={mutatingState}
            >
              Cancel
            </Button>
            <Button
              variant={isActive ? 'destructive' : 'primary'}
              loading={mutatingState}
              onClick={() => void handleDeactivateToggle()}
            >
              {isActive ? 'Deactivate project' : 'Reactivate project'}
            </Button>
          </>
        }
      >
        <p className="text-[14px] text-[var(--color-text-secondary)]">
          {isActive
            ? `Deactivating "${project.name}" hides it from active projects and dashboard summaries while keeping all files, links, team assignments, and activity intact.`
            : `Reactivating "${project.name}" restores it to active project views and dashboard summaries.`}
        </p>
      </Drawer>

      {/* Delete project confirmation drawer */}
      <Drawer
        open={deleteDrawerOpen}
        onClose={() => setDeleteDrawerOpen(false)}
        title="Delete project"
        description={`Are you sure you want to permanently delete "${project.name}"?`}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setDeleteDrawerOpen(false)}
              disabled={mutatingState}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              loading={mutatingState}
              onClick={() => void handleDelete()}
            >
              Delete project
            </Button>
          </>
        }
      >
        <p className="text-[14px] text-[var(--color-text-secondary)]">
          All project details, attachments, links, and activity logs for{' '}
          <strong>{project.client_name}</strong> will be permanently removed from this workspace.
        </p>
      </Drawer>
    </div>
  );
}
