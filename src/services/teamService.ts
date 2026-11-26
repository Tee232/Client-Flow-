import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';
import type { Profile, WorkspaceMember, WorkspaceRole } from '../types';

const PREVIEW_MEMBERS_KEY = 'clientflow-preview-members';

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

function getPreviewSeedMembers(): WorkspaceMember[] {
  return [
    {
      id: '20000000-0000-0000-0000-000000000001',
      workspace_id: '00000000-0000-0000-0000-000000000001',
      user_id: '00000000-0000-0000-0000-000000000101',
      role: 'Owner',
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
      created_at: '2026-01-02T00:00:00.000Z',
      profile: {
        id: '00000000-0000-0000-0000-000000000102',
        full_name: 'Jordan Lee',
        email: 'member@clientflow.studio',
        created_at: '2026-01-02T00:00:00.000Z',
      },
    },
  ];
}

function readPreviewMembers(): WorkspaceMember[] {
  try {
    const raw = localStorage.getItem(PREVIEW_MEMBERS_KEY);
    if (raw) {
      return JSON.parse(raw) as WorkspaceMember[];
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
  const { data, error } = await supabase
    .from('workspace_members')
    .select('id, workspace_id, user_id, role, created_at, profiles ( id, full_name, email, created_at )')
    .eq('workspace_id', workspaceId)
    .order('created_at', { ascending: true });

  if (error) {
    throw new TeamError('Failed to load workspace members.');
  }

  return (data ?? []).map((row) => {
    const profileRecord = (
      Array.isArray(row.profiles) ? row.profiles[0] : row.profiles
    ) as Profile | undefined;
    return {
      id: row.id,
      workspace_id: row.workspace_id,
      user_id: row.user_id,
      role: row.role === 'Owner' ? 'Owner' : 'Member',
      created_at: row.created_at,
      profile: profileRecord,
    };
  });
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
    throw new TeamError(error.message || 'Unable to remove team member.');
  }
}
