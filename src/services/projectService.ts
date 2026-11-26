import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';
import type {
  Profile,
  Project,
  ProjectActivityItem,
  ProjectActivityType,
  ProjectAssignedMember,
  ProjectFile,
  ProjectLink,
  ProjectStatus,
  WorkspaceMember,
  WorkspaceRole,
} from '../types';

const PREVIEW_PROJECTS_KEY = 'clientflow-preview-projects';
const PREVIEW_MEMBERS_KEY = 'clientflow-preview-members';
const UPCOMING_WINDOW_DAYS = 14;

export interface DashboardSummary {
  totalProjects: number;
  activeProjects: number;
  completedProjects: number;
  upcomingDeadlinesCount: number;
  overdueCount: number;
  inProgressCount: number;
  inReviewCount: number;
  notStartedCount: number;
  onHoldCount: number;
  averageCompletion: number;
  recentProjects: Project[];
  upcomingDeadlines: Project[];
}

export interface CreateProjectInput {
  workspaceId: string;
  actorRole: WorkspaceRole;
  actorName?: string;
  name: string;
  client_name: string;
  description: string;
  status: ProjectStatus;
  progress: number;
  start_date?: string;
  due_date: string;
  assigned_to: string | null;
  assigned_member_ids?: string[];
}

export interface UpdateProjectInput {
  workspaceId: string;
  projectId: string;
  actorUserId: string;
  actorRole: WorkspaceRole;
  actorName?: string;
  name?: string;
  client_name?: string;
  description?: string;
  status?: ProjectStatus;
  progress?: number;
  start_date?: string;
  due_date?: string;
  assigned_to?: string | null;
  assigned_member_ids?: string[];
  is_active?: boolean;
}

export interface AddProjectFileInput {
  workspaceId: string;
  projectId: string;
  actorRole: WorkspaceRole;
  actorName: string;
  name: string;
  file_type: string;
  size_label?: string;
  url?: string;
}

export interface UpdateProjectFileInput {
  workspaceId: string;
  projectId: string;
  fileId: string;
  actorRole: WorkspaceRole;
  actorName: string;
  name: string;
  file_type: string;
  size_label?: string;
  url?: string;
}

export interface AddProjectLinkInput {
  workspaceId: string;
  projectId: string;
  actorRole: WorkspaceRole;
  actorName: string;
  title: string;
  url: string;
  category?: string;
}

export interface UpdateProjectLinkInput {
  workspaceId: string;
  projectId: string;
  linkId: string;
  actorRole: WorkspaceRole;
  actorName: string;
  title: string;
  url: string;
  category?: string;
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

function createActivity(
  type: ProjectActivityType,
  message: string,
  actorName: string,
  createdAt = new Date().toISOString()
): ProjectActivityItem {
  return {
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    type,
    message,
    actor_name: actorName,
    created_at: createdAt,
  };
}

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
      start_date: offsetIsoDate(-18),
      due_date: offsetIsoDate(4),
      assigned_to: '00000000-0000-0000-0000-000000000102',
      assignee_name: 'Jordan Lee',
      assigned_members: [
        {
          user_id: '00000000-0000-0000-0000-000000000102',
          full_name: 'Jordan Lee',
          email: 'member@clientflow.studio',
          role: 'Member',
          assigned_at: '2026-11-01T09:05:00.000Z',
        },
        {
          user_id: '00000000-0000-0000-0000-000000000101',
          full_name: 'Alex Morgan',
          email: 'owner@clientflow.studio',
          role: 'Owner',
          assigned_at: '2026-11-02T10:15:00.000Z',
        },
      ],
      files: [
        {
          id: 'file-1',
          name: 'Northstar-Brand-Guidelines-v2.pdf',
          file_type: 'PDF',
          size_label: '4.2 MB',
          url: 'https://example.com/files/Northstar-Brand-Guidelines-v2.pdf',
          uploaded_at: '2026-11-18T11:20:00.000Z',
          uploaded_by: 'Alex Morgan',
        },
        {
          id: 'file-2',
          name: 'Packaging-Dielines-Kit.zip',
          file_type: 'ZIP',
          size_label: '12.8 MB',
          uploaded_at: '2026-11-22T15:10:00.000Z',
          uploaded_by: 'Jordan Lee',
        },
      ],
      links: [
        {
          id: 'link-1',
          title: 'Figma Brand Library',
          url: 'https://www.figma.com',
          category: 'Design',
          added_at: '2026-11-05T14:00:00.000Z',
          added_by: 'Alex Morgan',
        },
        {
          id: 'link-2',
          title: 'Client Creative Brief',
          url: 'https://docs.google.com',
          category: 'Brief',
          added_at: '2026-11-01T09:30:00.000Z',
          added_by: 'Alex Morgan',
        },
      ],
      activity: [
        {
          id: 'act-1',
          type: 'progress_updated',
          message: 'Updated project progress from 50% to 65%',
          actor_name: 'Jordan Lee',
          created_at: '2026-11-25T14:30:00.000Z',
        },
        {
          id: 'act-2',
          type: 'resource_updated',
          message: 'Uploaded Packaging-Dielines-Kit.zip',
          actor_name: 'Jordan Lee',
          created_at: '2026-11-22T15:10:00.000Z',
        },
        {
          id: 'act-3',
          type: 'team_updated',
          message: 'Assigned Jordan Lee and Alex Morgan to project',
          actor_name: 'Alex Morgan',
          created_at: '2026-11-02T10:15:00.000Z',
        },
        {
          id: 'act-4',
          type: 'created',
          message: 'Created project Brand Identity Refresh for Northstar Goods',
          actor_name: 'Alex Morgan',
          created_at: '2026-11-01T09:00:00.000Z',
        },
      ],
      is_active: true,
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
      start_date: offsetIsoDate(-25),
      due_date: offsetIsoDate(9),
      assigned_to: '00000000-0000-0000-0000-000000000102',
      assignee_name: 'Jordan Lee',
      assigned_members: [
        {
          user_id: '00000000-0000-0000-0000-000000000102',
          full_name: 'Jordan Lee',
          email: 'member@clientflow.studio',
          role: 'Member',
          assigned_at: '2026-10-22T11:05:00.000Z',
        },
      ],
      files: [
        {
          id: 'file-3',
          name: 'QA-Checklist-Autumn-Site.pdf',
          file_type: 'PDF',
          size_label: '1.1 MB',
          uploaded_at: '2026-11-23T09:15:00.000Z',
          uploaded_by: 'Jordan Lee',
        },
      ],
      links: [
        {
          id: 'link-3',
          title: 'Staging Preview URL',
          url: 'https://vercel.com',
          category: 'Staging',
          added_at: '2026-11-24T16:00:00.000Z',
          added_by: 'Jordan Lee',
        },
      ],
      activity: [
        {
          id: 'act-5',
          type: 'status_changed',
          message: 'Moved status from In progress to In review',
          actor_name: 'Jordan Lee',
          created_at: '2026-11-24T16:15:00.000Z',
        },
        {
          id: 'act-6',
          type: 'created',
          message: 'Created project Autumn Campaign Microsite for Verge Studio',
          actor_name: 'Alex Morgan',
          created_at: '2026-10-22T11:00:00.000Z',
        },
      ],
      is_active: true,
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
      start_date: offsetIsoDate(-45),
      due_date: offsetIsoDate(-5),
      assigned_to: '00000000-0000-0000-0000-000000000101',
      assignee_name: 'Alex Morgan',
      assigned_members: [
        {
          user_id: '00000000-0000-0000-0000-000000000101',
          full_name: 'Alex Morgan',
          email: 'owner@clientflow.studio',
          role: 'Owner',
          assigned_at: '2026-10-05T08:30:00.000Z',
        },
      ],
      files: [],
      links: [],
      activity: [
        {
          id: 'act-7',
          type: 'status_changed',
          message: 'Marked project as Completed (100%)',
          actor_name: 'Alex Morgan',
          created_at: '2026-11-20T10:00:00.000Z',
        },
        {
          id: 'act-8',
          type: 'created',
          message: 'Created project Packaging Design System for Kora Botanicals',
          actor_name: 'Alex Morgan',
          created_at: '2026-10-05T08:30:00.000Z',
        },
      ],
      is_active: true,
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
      start_date: offsetIsoDate(2),
      due_date: offsetIsoDate(21),
      assigned_to: null,
      assignee_name: null,
      assigned_members: [],
      files: [],
      links: [],
      activity: [
        {
          id: 'act-9',
          type: 'created',
          message: 'Created project Q1 Product Launch Deck for Lumen Health',
          actor_name: 'Alex Morgan',
          created_at: '2026-11-18T12:00:00.000Z',
        },
      ],
      is_active: true,
      created_at: '2026-11-18T12:00:00.000Z',
      updated_at: '2026-11-22T09:45:00.000Z',
    },
    {
      id: '10000000-0000-0000-0000-000000000005',
      workspace_id: '00000000-0000-0000-0000-000000000001',
      name: 'Design System Audit',
      client_name: 'Studio Meridian',
      description: 'Component accessibility review, typography tokens, and Figma library sync.',
      status: 'In progress',
      progress: 35,
      start_date: offsetIsoDate(-6),
      due_date: offsetIsoDate(11),
      assigned_to: '00000000-0000-0000-0000-000000000101',
      assignee_name: 'Alex Morgan',
      assigned_members: [
        {
          user_id: '00000000-0000-0000-0000-000000000101',
          full_name: 'Alex Morgan',
          email: 'owner@clientflow.studio',
          role: 'Owner',
          assigned_at: '2026-11-10T10:00:00.000Z',
        },
      ],
      files: [],
      links: [],
      activity: [
        {
          id: 'act-10',
          type: 'created',
          message: 'Created project Design System Audit for Studio Meridian',
          actor_name: 'Alex Morgan',
          created_at: '2026-11-10T10:00:00.000Z',
        },
      ],
      is_active: true,
      created_at: '2026-11-10T10:00:00.000Z',
      updated_at: '2026-11-23T11:20:00.000Z',
    },
  ];
}

function getPreviewAssigneeCatalog(): WorkspaceAssignee[] {
  try {
    const raw = localStorage.getItem(PREVIEW_MEMBERS_KEY);
    if (raw) {
      const members = JSON.parse(raw) as WorkspaceMember[];
      const mapped = members
        .filter((m) => m.profile)
        .map((m) => ({
          id: m.user_id,
          full_name: m.profile!.full_name,
          email: m.profile!.email,
          role: m.role,
        }));
      if (mapped.length > 0) return mapped;
    }
  } catch {
    // fallback to seed assignees
  }
  return PREVIEW_ASSIGNEES;
}

function normalizeProject(raw: Partial<Project> & Pick<Project, 'id' | 'workspace_id' | 'name' | 'client_name' | 'status' | 'progress' | 'due_date' | 'created_at' | 'updated_at'>): Project {
  const catalog = getPreviewAssigneeCatalog();

  let assignedMembers: ProjectAssignedMember[] = Array.isArray(raw.assigned_members)
    ? raw.assigned_members
    : [];

  if (assignedMembers.length === 0 && raw.assigned_to) {
    const match = catalog.find((a) => a.id === raw.assigned_to);
    assignedMembers = [
      {
        user_id: raw.assigned_to,
        full_name: raw.assignee_name ?? match?.full_name ?? 'Workspace Member',
        email: match?.email ?? 'member@clientflow.studio',
        role: match?.role ?? 'Member',
        assigned_at: raw.created_at,
      },
    ];
  }

  return {
    id: raw.id,
    workspace_id: raw.workspace_id,
    name: raw.name,
    client_name: raw.client_name,
    description: raw.description ?? '',
    status: raw.status,
    progress: raw.progress,
    start_date: raw.start_date ?? raw.created_at.slice(0, 10),
    due_date: raw.due_date,
    assigned_to: assignedMembers[0]?.user_id ?? raw.assigned_to ?? null,
    assignee_name: assignedMembers[0]?.full_name ?? raw.assignee_name ?? null,
    assigned_members: assignedMembers,
    files: Array.isArray(raw.files) ? raw.files : [],
    links: Array.isArray(raw.links) ? raw.links : [],
    activity: Array.isArray(raw.activity) ? raw.activity : [],
    is_active: raw.is_active !== false,
    created_at: raw.created_at,
    updated_at: raw.updated_at,
  };
}

function readPreviewProjects(): Project[] {
  try {
    const raw = localStorage.getItem(PREVIEW_PROJECTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Project[];
      return parsed.map(normalizeProject);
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

function resolveAssignedMembersFromIds(
  memberIds: string[],
  existingMembers: ProjectAssignedMember[],
  catalog: WorkspaceAssignee[]
): ProjectAssignedMember[] {
  const uniqueIds = Array.from(new Set(memberIds.filter(Boolean)));
  const nowIso = new Date().toISOString();

  return uniqueIds
    .map((id) => {
      const prev = existingMembers.find((m) => m.user_id === id);
      if (prev) return prev;
      const found = catalog.find((a) => a.id === id);
      if (!found) return null;
      return {
        user_id: found.id,
        full_name: found.full_name,
        email: found.email,
        role: found.role,
        assigned_at: nowIso,
      };
    })
    .filter((item): item is ProjectAssignedMember => Boolean(item));
}

function isValidHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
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
  return normalizeProject({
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
  });
}

/**
 * Lists workspace members available for project assignment.
 */
export async function listWorkspaceAssignees(
  workspaceId: string
): Promise<WorkspaceAssignee[]> {
  if (!isSupabaseConfigured()) {
    return workspaceId === '00000000-0000-0000-0000-000000000001'
      ? getPreviewAssigneeCatalog()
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
  const nowIso = new Date().toISOString();
  const startDate = input.start_date || nowIso.slice(0, 10);

  if (!isSupabaseConfigured()) {
    const projects = readPreviewProjects();
    const catalog = getPreviewAssigneeCatalog();
    const memberIds =
      input.assigned_member_ids !== undefined
        ? input.assigned_member_ids
        : input.assigned_to
          ? [input.assigned_to]
          : [];
    const assignedMembers = resolveAssignedMembersFromIds(memberIds, [], catalog);
    const actorName = input.actorName || 'Alex Morgan';

    const created: Project = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      workspace_id: input.workspaceId,
      name: trimmedName,
      client_name: trimmedClient,
      description: input.description.trim(),
      status: input.status,
      progress: normalizedProgress,
      start_date: startDate,
      due_date: input.due_date,
      assigned_to: assignedMembers[0]?.user_id ?? null,
      assignee_name: assignedMembers[0]?.full_name ?? null,
      assigned_members: assignedMembers,
      files: [],
      links: [],
      activity: [
        createActivity(
          'created',
          `Created project ${trimmedName} for ${trimmedClient}`,
          actorName,
          nowIso
        ),
      ],
      is_active: true,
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
  const isAssignedMember =
    existing.assigned_to === input.actorUserId ||
    existing.assigned_members.some((m) => m.user_id === input.actorUserId);

  if (!isOwner && !isAssignedMember) {
    throw new ProjectError('You do not have permission to update this project.');
  }

  if (!isOwner) {
    const attemptedOwnerOnlyField =
      (input.name !== undefined && input.name.trim() !== existing.name) ||
      (input.client_name !== undefined && input.client_name.trim() !== existing.client_name) ||
      (input.start_date !== undefined && input.start_date !== existing.start_date) ||
      (input.due_date !== undefined && input.due_date !== existing.due_date) ||
      (input.assigned_to !== undefined && input.assigned_to !== existing.assigned_to) ||
      input.assigned_member_ids !== undefined ||
      input.is_active !== undefined;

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
        start_date:
          input.start_date !== undefined ? input.start_date : existing.start_date,
        due_date: input.due_date !== undefined ? input.due_date : existing.due_date,
        assigned_to:
          input.assigned_to !== undefined ? input.assigned_to : existing.assigned_to,
        is_active:
          input.is_active !== undefined ? input.is_active : existing.is_active,
      }
    : {};

  if (!isSupabaseConfigured()) {
    const projects = readPreviewProjects();
    const catalog = getPreviewAssigneeCatalog();
    const nowIso = new Date().toISOString();
    const actorName =
      input.actorName ||
      catalog.find((a) => a.id === input.actorUserId)?.full_name ||
      (isOwner ? 'Alex Morgan' : 'Team Member');

    let nextMembers = existing.assigned_members;
    if (isOwner) {
      if (input.assigned_member_ids !== undefined) {
        nextMembers = resolveAssignedMembersFromIds(
          input.assigned_member_ids,
          existing.assigned_members,
          catalog
        );
      } else if (input.assigned_to !== undefined) {
        nextMembers = input.assigned_to
          ? resolveAssignedMembersFromIds(
              [input.assigned_to],
              existing.assigned_members,
              catalog
            )
          : [];
      }
    }

    const newEntries: ProjectActivityItem[] = [];
    if (nextStatus !== existing.status) {
      newEntries.push(
        createActivity(
          'status_changed',
          `Changed status from ${existing.status} to ${nextStatus}`,
          actorName,
          nowIso
        )
      );
    }
    if (nextProgress !== existing.progress) {
      newEntries.push(
        createActivity(
          'progress_updated',
          `Updated progress from ${existing.progress}% to ${nextProgress}%`,
          actorName,
          nowIso
        )
      );
    }
    if (
      isOwner &&
      input.is_active !== undefined &&
      input.is_active !== existing.is_active
    ) {
      newEntries.push(
        createActivity(
          input.is_active ? 'reactivated' : 'deactivated',
          input.is_active ? 'Reactivated project' : 'Deactivated project',
          actorName,
          nowIso
        )
      );
    }

    const prevMemberIds = existing.assigned_members.map((m) => m.user_id).sort().join(',');
    const nextMemberIds = nextMembers.map((m) => m.user_id).sort().join(',');
    if (isOwner && prevMemberIds !== nextMemberIds) {
      newEntries.push(
        createActivity(
          'team_updated',
          nextMembers.length > 0
            ? `Updated assigned team (${nextMembers.map((m) => m.full_name).join(', ')})`
            : 'Cleared assigned team members',
          actorName,
          nowIso
        )
      );
    }

    const detailsChanged =
      (isOwner &&
        ((ownerPayload.name && ownerPayload.name !== existing.name) ||
          (ownerPayload.client_name && ownerPayload.client_name !== existing.client_name) ||
          (ownerPayload.start_date && ownerPayload.start_date !== existing.start_date) ||
          (ownerPayload.due_date && ownerPayload.due_date !== existing.due_date))) ||
      nextDescription !== existing.description;

    if (detailsChanged && newEntries.length === 0) {
      newEntries.push(
        createActivity('updated', 'Updated project details', actorName, nowIso)
      );
    } else if (detailsChanged) {
      newEntries.push(
        createActivity('updated', 'Updated project details', actorName, nowIso)
      );
    }

    const updated: Project = {
      ...existing,
      ...ownerPayload,
      description: nextDescription,
      status: nextStatus,
      progress: nextProgress,
      assigned_members: nextMembers,
      assigned_to: nextMembers[0]?.user_id ?? null,
      assignee_name: nextMembers[0]?.full_name ?? null,
      activity: [...newEntries, ...existing.activity],
      updated_at: nowIso,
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
 * Deactivates a workspace project (Workspace Owner only).
 */
export async function deactivateProject(input: {
  workspaceId: string;
  projectId: string;
  actorUserId: string;
  actorRole: WorkspaceRole;
  actorName?: string;
}): Promise<Project> {
  if (input.actorRole !== 'Owner') {
    throw new ProjectError('Only Workspace Owners can deactivate projects.');
  }
  return updateProject({
    ...input,
    is_active: false,
  });
}

/**
 * Reactivates a deactivated workspace project (Workspace Owner only).
 */
export async function reactivateProject(input: {
  workspaceId: string;
  projectId: string;
  actorUserId: string;
  actorRole: WorkspaceRole;
  actorName?: string;
}): Promise<Project> {
  if (input.actorRole !== 'Owner') {
    throw new ProjectError('Only Workspace Owners can reactivate projects.');
  }
  return updateProject({
    ...input,
    is_active: true,
  });
}

/**
 * Adds a workspace member to a project (Workspace Owner only).
 */
export async function addProjectMember(input: {
  workspaceId: string;
  projectId: string;
  actorUserId: string;
  actorRole: WorkspaceRole;
  actorName?: string;
  memberId: string;
}): Promise<Project> {
  if (input.actorRole !== 'Owner') {
    throw new ProjectError('Only Workspace Owners can manage project team members.');
  }

  const existing = await getProjectById(input.workspaceId, input.projectId);
  if (!existing) {
    throw new ProjectError('Project not found in this workspace.');
  }

  if (existing.assigned_members.some((m) => m.user_id === input.memberId)) {
    return existing;
  }

  const nextIds = [...existing.assigned_members.map((m) => m.user_id), input.memberId];
  return updateProject({
    workspaceId: input.workspaceId,
    projectId: input.projectId,
    actorUserId: input.actorUserId,
    actorRole: input.actorRole,
    actorName: input.actorName,
    assigned_member_ids: nextIds,
  });
}

/**
 * Removes an assigned member from a project (Workspace Owner only).
 */
export async function removeProjectMember(input: {
  workspaceId: string;
  projectId: string;
  actorUserId: string;
  actorRole: WorkspaceRole;
  actorName?: string;
  memberId: string;
}): Promise<Project> {
  if (input.actorRole !== 'Owner') {
    throw new ProjectError('Only Workspace Owners can manage project team members.');
  }

  const existing = await getProjectById(input.workspaceId, input.projectId);
  if (!existing) {
    throw new ProjectError('Project not found in this workspace.');
  }

  const nextIds = existing.assigned_members
    .map((m) => m.user_id)
    .filter((id) => id !== input.memberId);

  return updateProject({
    workspaceId: input.workspaceId,
    projectId: input.projectId,
    actorUserId: input.actorUserId,
    actorRole: input.actorRole,
    actorName: input.actorName,
    assigned_member_ids: nextIds,
  });
}

/**
 * Adds a file attachment record to a project (Workspace Owner only).
 */
export async function addProjectFile(input: AddProjectFileInput): Promise<Project> {
  if (input.actorRole !== 'Owner') {
    throw new ProjectError('Only Workspace Owners can add project files.');
  }
  const trimmedName = input.name.trim();
  const trimmedType = input.file_type.trim() || 'File';
  if (!trimmedName) {
    throw new ProjectError('File name is required.');
  }

  const projects = readPreviewProjects();
  const existing = projects.find(
    (p) => p.id === input.projectId && p.workspace_id === input.workspaceId
  );
  if (!existing) {
    throw new ProjectError('Project not found in this workspace.');
  }

  const nowIso = new Date().toISOString();
  const fileRecord: ProjectFile = {
    id: `file-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: trimmedName,
    file_type: trimmedType.toUpperCase(),
    size_label: input.size_label?.trim() || '1.0 MB',
    url: input.url?.trim() || undefined,
    uploaded_at: nowIso,
    uploaded_by: input.actorName,
  };

  const updated: Project = {
    ...existing,
    files: [fileRecord, ...existing.files],
    activity: [
      createActivity('resource_updated', `Uploaded file ${trimmedName}`, input.actorName, nowIso),
      ...existing.activity,
    ],
    updated_at: nowIso,
  };

  writePreviewProjects(projects.map((p) => (p.id === updated.id ? updated : p)));
  return updated;
}

/**
 * Updates an existing project file attachment (Workspace Owner only).
 */
export async function updateProjectFile(input: UpdateProjectFileInput): Promise<Project> {
  if (input.actorRole !== 'Owner') {
    throw new ProjectError('Only Workspace Owners can edit project files.');
  }
  const trimmedName = input.name.trim();
  if (!trimmedName) {
    throw new ProjectError('File name is required.');
  }

  const projects = readPreviewProjects();
  const existing = projects.find(
    (p) => p.id === input.projectId && p.workspace_id === input.workspaceId
  );
  if (!existing) {
    throw new ProjectError('Project not found in this workspace.');
  }

  const nowIso = new Date().toISOString();
  const updated: Project = {
    ...existing,
    files: existing.files.map((f) =>
      f.id === input.fileId
        ? {
            ...f,
            name: trimmedName,
            file_type: input.file_type.trim().toUpperCase() || f.file_type,
            size_label: input.size_label?.trim() || f.size_label,
            url: input.url?.trim() || f.url,
          }
        : f
    ),
    activity: [
      createActivity('resource_updated', `Updated file ${trimmedName}`, input.actorName, nowIso),
      ...existing.activity,
    ],
    updated_at: nowIso,
  };

  writePreviewProjects(projects.map((p) => (p.id === updated.id ? updated : p)));
  return updated;
}

/**
 * Removes a project file attachment (Workspace Owner only).
 */
export async function removeProjectFile(input: {
  workspaceId: string;
  projectId: string;
  fileId: string;
  actorRole: WorkspaceRole;
  actorName: string;
}): Promise<Project> {
  if (input.actorRole !== 'Owner') {
    throw new ProjectError('Only Workspace Owners can remove project files.');
  }

  const projects = readPreviewProjects();
  const existing = projects.find(
    (p) => p.id === input.projectId && p.workspace_id === input.workspaceId
  );
  if (!existing) {
    throw new ProjectError('Project not found in this workspace.');
  }

  const target = existing.files.find((f) => f.id === input.fileId);
  const nowIso = new Date().toISOString();
  const updated: Project = {
    ...existing,
    files: existing.files.filter((f) => f.id !== input.fileId),
    activity: [
      createActivity(
        'resource_updated',
        `Removed file ${target?.name ?? 'attachment'}`,
        input.actorName,
        nowIso
      ),
      ...existing.activity,
    ],
    updated_at: nowIso,
  };

  writePreviewProjects(projects.map((p) => (p.id === updated.id ? updated : p)));
  return updated;
}

/**
 * Adds an external link resource to a project (Workspace Owner only).
 */
export async function addProjectLink(input: AddProjectLinkInput): Promise<Project> {
  if (input.actorRole !== 'Owner') {
    throw new ProjectError('Only Workspace Owners can add project links.');
  }
  const trimmedTitle = input.title.trim();
  const trimmedUrl = input.url.trim();
  if (!trimmedTitle || !trimmedUrl) {
    throw new ProjectError('Link title and URL are required.');
  }
  if (!isValidHttpUrl(trimmedUrl)) {
    throw new ProjectError('Enter a valid URL starting with http:// or https://.');
  }

  const projects = readPreviewProjects();
  const existing = projects.find(
    (p) => p.id === input.projectId && p.workspace_id === input.workspaceId
  );
  if (!existing) {
    throw new ProjectError('Project not found in this workspace.');
  }

  const nowIso = new Date().toISOString();
  const linkRecord: ProjectLink = {
    id: `link-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: trimmedTitle,
    url: trimmedUrl,
    category: input.category?.trim() || 'Reference',
    added_at: nowIso,
    added_by: input.actorName,
  };

  const updated: Project = {
    ...existing,
    links: [linkRecord, ...existing.links],
    activity: [
      createActivity('resource_updated', `Added link ${trimmedTitle}`, input.actorName, nowIso),
      ...existing.activity,
    ],
    updated_at: nowIso,
  };

  writePreviewProjects(projects.map((p) => (p.id === updated.id ? updated : p)));
  return updated;
}

/**
 * Updates an external project link (Workspace Owner only).
 */
export async function updateProjectLink(input: UpdateProjectLinkInput): Promise<Project> {
  if (input.actorRole !== 'Owner') {
    throw new ProjectError('Only Workspace Owners can edit project links.');
  }
  const trimmedTitle = input.title.trim();
  const trimmedUrl = input.url.trim();
  if (!trimmedTitle || !trimmedUrl) {
    throw new ProjectError('Link title and URL are required.');
  }
  if (!isValidHttpUrl(trimmedUrl)) {
    throw new ProjectError('Enter a valid URL starting with http:// or https://.');
  }

  const projects = readPreviewProjects();
  const existing = projects.find(
    (p) => p.id === input.projectId && p.workspace_id === input.workspaceId
  );
  if (!existing) {
    throw new ProjectError('Project not found in this workspace.');
  }

  const nowIso = new Date().toISOString();
  const updated: Project = {
    ...existing,
    links: existing.links.map((l) =>
      l.id === input.linkId
        ? {
            ...l,
            title: trimmedTitle,
            url: trimmedUrl,
            category: input.category?.trim() || l.category,
          }
        : l
    ),
    activity: [
      createActivity('resource_updated', `Updated link ${trimmedTitle}`, input.actorName, nowIso),
      ...existing.activity,
    ],
    updated_at: nowIso,
  };

  writePreviewProjects(projects.map((p) => (p.id === updated.id ? updated : p)));
  return updated;
}

/**
 * Removes an external project link (Workspace Owner only).
 */
export async function removeProjectLink(input: {
  workspaceId: string;
  projectId: string;
  linkId: string;
  actorRole: WorkspaceRole;
  actorName: string;
}): Promise<Project> {
  if (input.actorRole !== 'Owner') {
    throw new ProjectError('Only Workspace Owners can remove project links.');
  }

  const projects = readPreviewProjects();
  const existing = projects.find(
    (p) => p.id === input.projectId && p.workspace_id === input.workspaceId
  );
  if (!existing) {
    throw new ProjectError('Project not found in this workspace.');
  }

  const target = existing.links.find((l) => l.id === input.linkId);
  const nowIso = new Date().toISOString();
  const updated: Project = {
    ...existing,
    links: existing.links.filter((l) => l.id !== input.linkId),
    activity: [
      createActivity(
        'resource_updated',
        `Removed link ${target?.title ?? 'resource'}`,
        input.actorName,
        nowIso
      ),
      ...existing.activity,
    ],
    updated_at: nowIso,
  };

  writePreviewProjects(projects.map((p) => (p.id === updated.id ? updated : p)));
  return updated;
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
 * Computes live dashboard summary metrics, recent projects, and upcoming deadlines
 * over active (non-deactivated) workspace projects.
 */
export function computeDashboardSummary(
  projects: Project[],
  referenceDate: Date = new Date()
): DashboardSummary {
  const activePool = projects.filter((p) => p.is_active !== false);
  const startOfToday = new Date(referenceDate);
  startOfToday.setHours(0, 0, 0, 0);

  const windowEnd = new Date(startOfToday);
  windowEnd.setDate(windowEnd.getDate() + UPCOMING_WINDOW_DAYS);

  const completedProjects = activePool.filter((p) => p.status === 'Completed').length;
  const activeProjects = activePool.filter((p) => p.status !== 'Completed').length;
  const inProgressCount = activePool.filter((p) => p.status === 'In progress').length;
  const inReviewCount = activePool.filter((p) => p.status === 'In review').length;
  const notStartedCount = activePool.filter((p) => p.status === 'Not started').length;
  const onHoldCount = activePool.filter((p) => p.status === 'On hold').length;
  const overdueCount = activePool.filter((p) => isProjectOverdue(p, referenceDate)).length;
  const averageCompletion =
    activePool.length > 0
      ? Math.round(activePool.reduce((sum, p) => sum + p.progress, 0) / activePool.length)
      : 0;

  const upcomingDeadlines = activePool
    .filter((p) => {
      if (p.status === 'Completed' || !p.due_date) return false;
      const due = new Date(`${p.due_date}T00:00:00`);
      return due <= windowEnd;
    })
    .sort((a, b) => a.due_date.localeCompare(b.due_date));

  const recentProjects = [...activePool]
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
    .slice(0, 5);

  return {
    totalProjects: activePool.length,
    activeProjects,
    completedProjects,
    upcomingDeadlinesCount: upcomingDeadlines.length,
    overdueCount,
    inProgressCount,
    inReviewCount,
    notStartedCount,
    onHoldCount,
    averageCompletion,
    recentProjects,
    upcomingDeadlines: upcomingDeadlines.slice(0, 5),
  };
}

/**
 * Checks whether an active, non-completed project's due date is before today.
 */
export function isProjectOverdue(project: Project, referenceDate: Date = new Date()): boolean {
  if (project.is_active === false || project.status === 'Completed' || !project.due_date) {
    return false;
  }
  const todayIso = referenceDate.toISOString().slice(0, 10);
  return project.due_date < todayIso;
}
