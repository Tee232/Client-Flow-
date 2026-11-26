import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';
import type { Profile, Project, ProjectStatus, WorkspaceRole } from '../types';

const PREVIEW_PROJECTS_KEY = 'clientflow-preview-projects';
const UPCOMING_WINDOW_DAYS = 14;

export interface DashboardSummary {
  totalProjects: number;
  activeProjects: number;
  completedProjects: number;
  upcomingDeadlinesCount: number;
  recentProjects: Project[];
  upcomingDeadlines: Project[];
}

export interface CreateProjectInput {
  workspaceId: string;
  actorRole: WorkspaceRole;
  name: string;
  client_name: string;
  description: string;
  status: ProjectStatus;
  progress: number;
  due_date: string;
  assigned_to: string | null;
}

export interface UpdateProjectInput {
  workspaceId: string;
  projectId: string;
  actorUserId: string;
  actorRole: WorkspaceRole;
  name?: string;
  client_name?: string;
  description?: string;
  status?: ProjectStatus;
  progress?: number;
  due_date?: string;
  assigned_to?: string | null;
}

export interface WorkspaceAssignee {
  id: string;
  full_name: string;
  email: string;
  role: WorkspaceRole;
}

export class ProjectError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ProjectError';
  }
}

const PREVIEW_ASSIGNEES: WorkspaceAssignee[] = [
  {
    id: '00000000-0000-0000-0000-000000000101',
    full_name: 'Alex Morgan',
    email: 'owner@clientflow.studio',
    role: 'Owner',
  },
  {
    id: '00000000-0000-0000-0000-000000000102',
    full_name: 'Jordan Lee',
    email: 'member@clientflow.studio',
    role: 'Member',
  },
];

function getPreviewSeedProjects(): Project[] {
  const now = new Date();
  const offsetIsoDate = (daysFromNow: number): string => {
    const d = new Date(now);
    d.setDate(d.getDate() + daysFromNow);
    return d.toISOString().slice(0, 10);
  };

  return [
    {
      id: '10000000-0000-0000-0000-000000000001',
      workspace_id: '00000000-0000-0000-0000-000000000001',
      name: 'Brand Identity Refresh',
      client_name: 'Northstar Goods',
      description: 'Complete brand guidelines, typography refresh, and packaging templates.',
      status: 'In progress',
      progress: 65,
      due_date: offsetIsoDate(4),
      assigned_to: '00000000-0000-0000-0000-000000000102',
      assignee_name: 'Jordan Lee',
      created_at: '2026-11-01T09:00:00.000Z',
      updated_at: '2026-11-25T14:30:00.000Z',
    },
    {
      id: '10000000-0000-0000-0000-000000000002',
      workspace_id: '00000000-0000-0000-0000-000000000001',
      name: 'Autumn Campaign Microsite',
      client_name: 'Verge Studio',
      description: 'Interactive seasonal landing page and responsive asset kit.',
      status: 'In review',
      progress: 90,
      due_date: offsetIsoDate(9),
      assigned_to: '00000000-0000-0000-0000-000000000102',
      assignee_name: 'Jordan Lee',
      created_at: '2026-10-22T11:00:00.000Z',
      updated_at: '2026-11-24T16:15:00.000Z',
    },
    {
      id: '10000000-0000-0000-0000-000000000003',
      workspace_id: '00000000-0000-0000-0000-000000000001',
      name: 'Packaging Design System',
      client_name: 'Kora Botanicals',
      description: 'Retail box dielines and sustainable print specification.',
      status: 'Completed',
      progress: 100,
      due_date: offsetIsoDate(-5),
      assigned_to: '00000000-0000-0000-0000-000000000101',
      assignee_name: 'Alex Morgan',
      created_at: '2026-10-05T08:30:00.000Z',
      updated_at: '2026-11-20T10:00:00.000Z',
    },
    {
      id: '10000000-0000-0000-0000-000000000004',
      workspace_id: '00000000-0000-0000-0000-000000000001',
      name: 'Q1 Product Launch Deck',
      client_name: 'Lumen Health',
      description: 'Executive pitch narrative, visual charts, and social teaser graphics.',
      status: 'Not started',
      progress: 0,
      due_date: offsetIsoDate(21),
      assigned_to: null,
      assignee_name: null,
      created_at: '2026-11-18T12:00:00.000Z',
      updated_at: '2026-11-22T09:45:00.000Z',
    },
  ];
}

function readPreviewProjects(): Project[] {
  try {
    const raw = localStorage.getItem(PREVIEW_PROJECTS_KEY);
    if (raw) {
      return JSON.parse(raw) as Project[];
    }
    const seeded = getPreviewSeedProjects();
    localStorage.setItem(PREVIEW_PROJECTS_KEY, JSON.stringify(seeded));
    return seeded;
  } catch {
    return getPreviewSeedProjects();
  }
}

function writePreviewProjects(projects: Project[]): void {
  try {
    localStorage.setItem(PREVIEW_PROJECTS_KEY, JSON.stringify(projects));
  } catch {
    // Ignore storage errors
  }
}

function clampProgress(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.min(100, Math.max(0, Math.round(value)));
}

function mapSupabaseProjectRow(row: {
  id: string;
  workspace_id: string;
  name: string;
  client_name: string;
  description: string;
  status: ProjectStatus;
  progress: number;
  due_date: string;
  assigned_to: string | null;
  created_at: string;
  updated_at: string;
  profiles?: Pick<Profile, 'full_name'> | Array<Pick<Profile, 'full_name'>> | null;
}): Project {
  const profileField = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
  return {
    id: row.id,
    workspace_id: row.workspace_id,
    name: row.name,
    client_name: row.client_name,
    description: row.description,
    status: row.status,
    progress: row.progress,
    due_date: row.due_date,
    assigned_to: row.assigned_to,
    assignee_name: profileField?.full_name ?? null,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

/**
 * Lists workspace members available for project assignment.
 */
export async function listWorkspaceAssignees(
  workspaceId: string
): Promise<WorkspaceAssignee[]> {
  if (!isSupabaseConfigured()) {
    return workspaceId === '00000000-0000-0000-0000-000000000001'
      ? PREVIEW_ASSIGNEES
      : [];
  }

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('workspace_members')
    .select('user_id, role, profiles ( id, full_name, email )')
    .eq('workspace_id', workspaceId);

  if (error) {
    throw new ProjectError('Unable to load workspace members for assignment.');
  }

  return (data ?? [])
    .map((row) => {
      const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
      if (!profile) return null;
      return {
        id: profile.id,
        full_name: profile.full_name,
        email: profile.email,
        role: row.role === 'Owner' ? 'Owner' : 'Member',
      } as WorkspaceAssignee;
    })
    .filter((item): item is WorkspaceAssignee => Boolean(item));
}

/**
 * Retrieves all projects scoped to the active workspace.
 */
export async function listWorkspaceProjects(workspaceId: string): Promise<Project[]> {
  if (!isSupabaseConfigured()) {
    return readPreviewProjects().filter((project) => project.workspace_id === workspaceId);
  }

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('projects')
    .select(
      'id, workspace_id, name, client_name, description, status, progress, due_date, assigned_to, created_at, updated_at, profiles:assigned_to ( full_name )'
    )
    .eq('workspace_id', workspaceId)
    .order('updated_at', { ascending: false });

  if (error) {
    throw new ProjectError('Failed to load workspace projects.');
  }

  return (data ?? []).map(mapSupabaseProjectRow);
}

/**
 * Retrieves a single project scoped strictly to the active workspace.
 */
export async function getProjectById(
  workspaceId: string,
  projectId: string
): Promise<Project | null> {
  if (!isSupabaseConfigured()) {
    const projects = readPreviewProjects();
    return (
      projects.find(
        (project) => project.id === projectId && project.workspace_id === workspaceId
      ) ?? null
    );
  }

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('projects')
    .select(
      'id, workspace_id, name, client_name, description, status, progress, due_date, assigned_to, created_at, updated_at, profiles:assigned_to ( full_name )'
    )
    .eq('workspace_id', workspaceId)
    .eq('id', projectId)
    .maybeSingle();

  if (error) {
    throw new ProjectError('Unable to load project details.');
  }

  return data ? mapSupabaseProjectRow(data) : null;
}

/**
 * Creates a new project (Workspace Owner only).
 */
export async function createProject(input: CreateProjectInput): Promise<Project> {
  if (input.actorRole !== 'Owner') {
    throw new ProjectError('Only Workspace Owners can create projects.');
  }

  const trimmedName = input.name.trim();
  const trimmedClient = input.client_name.trim();
  if (!trimmedName || !trimmedClient || !input.due_date) {
    throw new ProjectError('Project name, client name, and due date are required.');
  }

  const normalizedProgress = clampProgress(input.progress);

  if (!isSupabaseConfigured()) {
    const projects = readPreviewProjects();
    const assignee = PREVIEW_ASSIGNEES.find((a) => a.id === input.assigned_to);
    const nowIso = new Date().toISOString();

    const created: Project = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      workspace_id: input.workspaceId,
      name: trimmedName,
      client_name: trimmedClient,
      description: input.description.trim(),
      status: input.status,
      progress: normalizedProgress,
      due_date: input.due_date,
      assigned_to: input.assigned_to || null,
      assignee_name: assignee?.full_name ?? null,
      created_at: nowIso,
      updated_at: nowIso,
    };

    writePreviewProjects([created, ...projects]);
    return created;
  }

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('projects')
    .insert({
      workspace_id: input.workspaceId,
      name: trimmedName,
      client_name: trimmedClient,
      description: input.description.trim(),
      status: input.status,
      progress: normalizedProgress,
      due_date: input.due_date,
      assigned_to: input.assigned_to || null,
    })
    .select(
      'id, workspace_id, name, client_name, description, status, progress, due_date, assigned_to, created_at, updated_at, profiles:assigned_to ( full_name )'
    )
    .single();

  if (error || !data) {
    throw new ProjectError(error?.message || 'Unable to create project.');
  }

  return mapSupabaseProjectRow(data);
}

/**
 * Updates a project according to role permissions:
 * - Owners can edit all fields on any workspace project.
 * - Team Members can update status, progress, and description only on assigned projects.
 */
export async function updateProject(input: UpdateProjectInput): Promise<Project> {
  const existing = await getProjectById(input.workspaceId, input.projectId);
  if (!existing) {
    throw new ProjectError('Project not found in this workspace.');
  }

  const isOwner = input.actorRole === 'Owner';
  const isAssignedMember = existing.assigned_to === input.actorUserId;

  if (!isOwner && !isAssignedMember) {
    throw new ProjectError('You do not have permission to update this project.');
  }

  if (!isOwner) {
    const attemptedOwnerOnlyField =
      (input.name !== undefined && input.name.trim() !== existing.name) ||
      (input.client_name !== undefined && input.client_name.trim() !== existing.client_name) ||
      (input.due_date !== undefined && input.due_date !== existing.due_date) ||
      (input.assigned_to !== undefined && input.assigned_to !== existing.assigned_to);

    if (attemptedOwnerOnlyField) {
      throw new ProjectError(
        'Team Members can only update status, progress, and description on assigned projects.'
      );
    }
  }

  const nextStatus = input.status ?? existing.status;
  const nextProgress =
    input.progress !== undefined ? clampProgress(input.progress) : existing.progress;
  const nextDescription =
    input.description !== undefined ? input.description.trim() : existing.description;

  const ownerPayload = isOwner
    ? {
        name: input.name !== undefined ? input.name.trim() : existing.name,
        client_name:
          input.client_name !== undefined
            ? input.client_name.trim()
            : existing.client_name,
        due_date: input.due_date !== undefined ? input.due_date : existing.due_date,
        assigned_to:
          input.assigned_to !== undefined ? input.assigned_to : existing.assigned_to,
      }
    : {};

  if (!isSupabaseConfigured()) {
    const projects = readPreviewProjects();
    const nextAssignedTo =
      ownerPayload.assigned_to !== undefined
        ? ownerPayload.assigned_to
        : existing.assigned_to;
    const assignee = PREVIEW_ASSIGNEES.find((a) => a.id === nextAssignedTo);

    const updated: Project = {
      ...existing,
      ...ownerPayload,
      description: nextDescription,
      status: nextStatus,
      progress: nextProgress,
      assignee_name: nextAssignedTo ? (assignee?.full_name ?? existing.assignee_name) : null,
      updated_at: new Date().toISOString(),
    };

    writePreviewProjects(
      projects.map((project) => (project.id === updated.id ? updated : project))
    );
    return updated;
  }

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('projects')
    .update({
      ...ownerPayload,
      description: nextDescription,
      status: nextStatus,
      progress: nextProgress,
      updated_at: new Date().toISOString(),
    })
    .eq('workspace_id', input.workspaceId)
    .eq('id', input.projectId)
    .select(
      'id, workspace_id, name, client_name, description, status, progress, due_date, assigned_to, created_at, updated_at, profiles:assigned_to ( full_name )'
    )
    .single();

  if (error || !data) {
    throw new ProjectError(error?.message || 'Unable to update project.');
  }

  return mapSupabaseProjectRow(data);
}

/**
 * Deletes a workspace project (Workspace Owner only).
 */
export async function deleteProject(
  workspaceId: string,
  projectId: string,
  actorRole: WorkspaceRole
): Promise<void> {
  if (actorRole !== 'Owner') {
    throw new ProjectError('Only Workspace Owners can delete projects.');
  }

  if (!isSupabaseConfigured()) {
    const projects = readPreviewProjects();
    const exists = projects.some(
      (p) => p.id === projectId && p.workspace_id === workspaceId
    );
    if (!exists) {
      throw new ProjectError('Project not found in this workspace.');
    }
    writePreviewProjects(projects.filter((p) => p.id !== projectId));
    return;
  }

  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from('projects')
    .delete()
    .eq('workspace_id', workspaceId)
    .eq('id', projectId);

  if (error) {
    throw new ProjectError(error.message || 'Unable to delete project.');
  }
}

/**
 * Computes live dashboard summary metrics, recent projects, and upcoming deadlines.
 */
export function computeDashboardSummary(
  projects: Project[],
  referenceDate: Date = new Date()
): DashboardSummary {
  const startOfToday = new Date(referenceDate);
  startOfToday.setHours(0, 0, 0, 0);

  const windowEnd = new Date(startOfToday);
  windowEnd.setDate(windowEnd.getDate() + UPCOMING_WINDOW_DAYS);

  const completedProjects = projects.filter((p) => p.status === 'Completed').length;
  const activeProjects = projects.filter((p) => p.status !== 'Completed').length;

  const upcomingDeadlines = projects
    .filter((p) => {
      if (p.status === 'Completed' || !p.due_date) return false;
      const due = new Date(`${p.due_date}T00:00:00`);
      return due <= windowEnd;
    })
    .sort((a, b) => a.due_date.localeCompare(b.due_date));

  const recentProjects = [...projects]
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
    .slice(0, 5);

  return {
    totalProjects: projects.length,
    activeProjects,
    completedProjects,
    upcomingDeadlinesCount: upcomingDeadlines.length,
    recentProjects,
    upcomingDeadlines: upcomingDeadlines.slice(0, 5),
  };
}

/**
 * Checks whether a non-completed project's due date is before today.
 */
export function isProjectOverdue(project: Project, referenceDate: Date = new Date()): boolean {
  if (project.status === 'Completed' || !project.due_date) {
    return false;
  }
  const todayIso = referenceDate.toISOString().slice(0, 10);
  return project.due_date < todayIso;
}
