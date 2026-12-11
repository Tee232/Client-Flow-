import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';
import type { MemberStatus, Profile, WorkspaceMember, WorkspaceRole } from '../types';

const PREVIEW_MEMBERS_KEY = 'clientflow-preview-members';
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export class TeamError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TeamError';
  }
}

export interface RemoveMemberInput {
  workspaceId: string;
  memberId: string;
  actorUserId: string;
  actorRole: WorkspaceRole;
}

export interface UpdateMemberInput {
  workspaceId: string;
  memberId: string;
  actorUserId: string;
  actorRole: WorkspaceRole;
  fullName: string;
  email: string;
  role: WorkspaceRole;
  jobTitle?: string;
}

export interface UpdateMemberStatusInput {
  workspaceId: string;
  memberId: string;
  actorUserId: string;
  actorRole: WorkspaceRole;
  status: MemberStatus;
}

function isMissingColumnError(error: { code?: string }): boolean {
  return error.code === '42703' || error.code === 'PGRST204';
}

function toMemberLoadError(error: { code?: string; message: string }): TeamError {
  const code = error.code ? ` (${error.code})` : '';
  return new TeamError(`Failed to load workspace members${code}: ${error.message}`);
}

function getPreviewSeedMembers(): WorkspaceMember[] {
  return [
    {
      id: '20000000-0000-0000-0000-000000000001',
      workspace_id: '00000000-0000-0000-0000-000000000001',
      user_id: '00000000-0000-0000-0000-000000000101',
      role: 'Owner',
      status: 'Active',
      job_title: 'Creative Director',
      created_at: '2026-01-01T00:00:00.000Z',
      profile: {
        id: '00000000-0000-0000-0000-000000000101',
        full_name: 'Alex Morgan',
        email: 'owner@clientflow.studio',
        created_at: '2026-01-01T00:00:00.000Z',
      },
    },
    {
      id: '20000000-0000-0000-0000-000000000002',
      workspace_id: '00000000-0000-0000-0000-000000000001',
      user_id: '00000000-0000-0000-0000-000000000102',
      role: 'Member',
      status: 'Active',
      job_title: 'Senior Brand Designer',
      invited_by: 'Alex Morgan',
      created_at: '2026-01-02T00:00:00.000Z',
      profile: {
        id: '00000000-0000-0000-0000-000000000102',
        full_name: 'Jordan Lee',
        email: 'member@clientflow.studio',
        created_at: '2026-01-02T00:00:00.000Z',
      },
    },
    {
      id: '20000000-0000-0000-0000-000000000003',
      workspace_id: '00000000-0000-0000-0000-000000000001',
      user_id: '00000000-0000-0000-0000-000000000107',
      role: 'Member',
      status: 'Active',
      job_title: 'Product Designer',
      invited_by: 'Alex Morgan',
      created_at: '2026-03-14T09:30:00.000Z',
      profile: {
        id: '00000000-0000-0000-0000-000000000107',
        full_name: 'Maya Lin',
        email: 'maya.lin@clientflow.com',
        created_at: '2026-03-14T09:30:00.000Z',
      },
    },
    {
      id: '20000000-0000-0000-0000-000000000004',
      workspace_id: '00000000-0000-0000-0000-000000000001',
      user_id: '00000000-0000-0000-0000-000000000108',
      role: 'Member',
      status: 'Active',
      job_title: 'Frontend Developer',
      invited_by: 'Alex Morgan',
      created_at: '2026-05-08T14:15:00.000Z',
      profile: {
        id: '00000000-0000-0000-0000-000000000108',
        full_name: 'Liam Vance',
        email: 'liam.vance@clientflow.com',
        created_at: '2026-05-08T14:15:00.000Z',
      },
    },
    {
      id: '20000000-0000-0000-0000-000000000005',
      workspace_id: '00000000-0000-0000-0000-000000000001',
      user_id: '00000000-0000-0000-0000-000000000109',
      role: 'Member',
      status: 'Deactivated',
      job_title: 'Brand Copywriter',
      invited_by: 'Alex Morgan',
      created_at: '2026-02-20T11:00:00.000Z',
      profile: {
        id: '00000000-0000-0000-0000-000000000109',
        full_name: 'Priya Nair',
        email: 'priya.nair@clientflow.com',
        created_at: '2026-02-20T11:00:00.000Z',
      },
    },
  ];
}

function normalizeMember(member: WorkspaceMember): WorkspaceMember {
  return {
    ...member,
    status: member.status ?? 'Active',
  };
}

interface SupabaseMemberRow {
  id: string;
  workspace_id: string;
  user_id: string;
  role: string;
  job_title?: string | null;
  created_at: string;
  profiles: Profile | Profile[] | null;
}

function mapSupabaseMembers(rows: SupabaseMemberRow[]): WorkspaceMember[] {
  return rows.map((row) => {
    const profileRecord = Array.isArray(row.profiles)
      ? row.profiles[0]
      : row.profiles ?? undefined;
    return {
      id: row.id,
      workspace_id: row.workspace_id,
      user_id: row.user_id,
      role: row.role.toLowerCase() === 'owner' ? 'Owner' : 'Member',
      status: 'Active',
      job_title: row.job_title ?? undefined,
      created_at: row.created_at,
      profile: profileRecord,
    };
  });
}

function readPreviewMembers(): WorkspaceMember[] {
  try {
    const raw = localStorage.getItem(PREVIEW_MEMBERS_KEY);
    if (raw) {
      return (JSON.parse(raw) as WorkspaceMember[]).map(normalizeMember);
    }
    const seeded = getPreviewSeedMembers();
    localStorage.setItem(PREVIEW_MEMBERS_KEY, JSON.stringify(seeded));
    return seeded;
  } catch {
    return getPreviewSeedMembers();
  }
}

function writePreviewMembers(members: WorkspaceMember[]): void {
  try {
    localStorage.setItem(PREVIEW_MEMBERS_KEY, JSON.stringify(members));
  } catch {
    // Ignore storage errors
  }
}

/**
 * Lists all members belonging to the active workspace.
 */
export async function listWorkspaceMembers(
  workspaceId: string
): Promise<WorkspaceMember[]> {
  if (!isSupabaseConfigured()) {
    return readPreviewMembers().filter((member) => member.workspace_id === workspaceId);
  }

  const supabase = getSupabaseClient();
  const memberSelect =
    'id, workspace_id, user_id, role, job_title, created_at, profiles ( id, full_name, email, created_at )';
  const baseMemberSelect =
    'id, workspace_id, user_id, role, created_at, profiles ( id, full_name, email, created_at )';
  const result = await supabase
    .from('workspace_members')
    .select(memberSelect)
    .eq('workspace_id', workspaceId)
    .order('created_at', { ascending: true });

  if (result.error) {
    if (!isMissingColumnError(result.error)) {
      throw toMemberLoadError(result.error);
    }

    const baseResult = await supabase
      .from('workspace_members')
      .select(baseMemberSelect)
      .eq('workspace_id', workspaceId)
      .order('created_at', { ascending: true });
    if (baseResult.error) {
      throw toMemberLoadError(baseResult.error);
    }
    return mapSupabaseMembers((baseResult.data ?? []) as SupabaseMemberRow[]);
  }

  return mapSupabaseMembers((result.data ?? []) as SupabaseMemberRow[]);
}

/**
 * Updates a workspace member's profile details and role (Workspace Owner only).
 */
export async function updateWorkspaceMember({
  workspaceId,
  memberId,
  actorUserId,
  actorRole,
  fullName,
  email,
  role,
  jobTitle,
}: UpdateMemberInput): Promise<WorkspaceMember> {
  if (actorRole !== 'Owner') {
    throw new TeamError('Only Workspace Owners can update workspace members.');
  }

  const trimmedName = fullName.trim();
  const normalizedEmail = email.trim().toLowerCase();
  if (!trimmedName) {
    throw new TeamError('Full name is required.');
  }
  if (!normalizedEmail || !EMAIL_PATTERN.test(normalizedEmail)) {
    throw new TeamError('Enter a valid email address.');
  }

  const members = readPreviewMembers();
  const target = members.find(
    (m) => m.id === memberId && m.workspace_id === workspaceId
  );
  if (!target) {
    throw new TeamError('Workspace member not found.');
  }

  if (target.user_id === actorUserId && role !== 'Owner') {
    throw new TeamError('You cannot demote your own Workspace Owner role.');
  }

  const duplicateEmail = members.some(
    (m) =>
      m.workspace_id === workspaceId &&
      m.id !== memberId &&
      m.profile?.email.toLowerCase() === normalizedEmail
  );
  if (duplicateEmail) {
    throw new TeamError('Another workspace member already uses this email address.');
  }

  const updated: WorkspaceMember = {
    ...target,
    role,
    job_title: jobTitle?.trim() || undefined,
    profile: target.profile
      ? {
          ...target.profile,
          full_name: trimmedName,
          email: normalizedEmail,
        }
      : {
          id: target.user_id,
          full_name: trimmedName,
          email: normalizedEmail,
          created_at: target.created_at,
        },
  };

  writePreviewMembers(members.map((m) => (m.id === memberId ? updated : m)));
  return updated;
}

/**
 * Activates or deactivates a Team Member (Workspace Owner only).
 */
export async function setWorkspaceMemberStatus({
  workspaceId,
  memberId,
  actorUserId,
  actorRole,
  status,
}: UpdateMemberStatusInput): Promise<WorkspaceMember> {
  if (actorRole !== 'Owner') {
    throw new TeamError('Only Workspace Owners can change member status.');
  }

  const members = readPreviewMembers();
  const target = members.find(
    (m) => m.id === memberId && m.workspace_id === workspaceId
  );
  if (!target) {
    throw new TeamError('Workspace member not found.');
  }
  if (target.role === 'Owner' || target.user_id === actorUserId) {
    throw new TeamError('Workspace Owners cannot be deactivated.');
  }

  const updated: WorkspaceMember = {
    ...target,
    status,
  };
  writePreviewMembers(members.map((m) => (m.id === memberId ? updated : m)));
  return updated;
}

/**
 * Removes a Team Member from the workspace (Workspace Owner only).
 */
export async function removeWorkspaceMember({
  workspaceId,
  memberId,
  actorUserId,
  actorRole,
}: RemoveMemberInput): Promise<void> {
  if (actorRole !== 'Owner') {
    throw new TeamError('Only Workspace Owners can remove workspace members.');
  }

  if (!isSupabaseConfigured()) {
    const members = readPreviewMembers();
    const target = members.find(
      (m) => m.id === memberId && m.workspace_id === workspaceId
    );
    if (!target) {
      throw new TeamError('Workspace member not found.');
    }
    if (target.role === 'Owner' || target.user_id === actorUserId) {
      throw new TeamError('Workspace Owners cannot be removed.');
    }

    writePreviewMembers(members.filter((m) => m.id !== memberId));
    return;
  }

  const supabase = getSupabaseClient();
  const { data: target, error: lookupError } = await supabase
    .from('workspace_members')
    .select('id, user_id, role')
    .eq('workspace_id', workspaceId)
    .eq('id', memberId)
    .maybeSingle();

  if (lookupError || !target) {
    throw new TeamError('Workspace member not found.');
  }

  if (target.role === 'Owner' || target.user_id === actorUserId) {
    throw new TeamError('Workspace Owners cannot be removed.');
  }

  const { error } = await supabase
    .from('workspace_members')
    .delete()
    .eq('workspace_id', workspaceId)
    .eq('id', memberId);

  if (error) {
    throw new TeamError(error.message || 'Unable to remove workspace member.');
  }
}
