import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';
import { getCurrentSession } from './authService';
import type { Invitation, WorkspaceMember, WorkspaceRole } from '../types';

const PREVIEW_INVITATIONS_KEY = 'clientflow-preview-invitations';
const PREVIEW_MEMBERS_KEY = 'clientflow-preview-members';
const PREVIEW_ACCEPTED_USERS_KEY = 'clientflow-preview-accepted-users';
const PREVIEW_AUTH_KEY = 'clientflow-preview-auth';
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INVITATION_EXPIRY_DAYS = 7;

export class InvitationError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = 'InvitationError';
    this.statusCode = statusCode;
  }
}

export interface CreateInvitationInput {
  workspaceId: string;
  actorUserId: string;
  actorRole: WorkspaceRole;
  email: string;
  jobTitle?: string;
  requestedRole?: WorkspaceRole;
}

export interface CreateInvitationResult {
  invitation: Invitation;
  previewAcceptUrl?: string;
}

export interface InvitationPreviewDetails {
  email: string;
  role: 'Member';
  workspaceName: string;
  expiresAt: string;
}

interface StoredPreviewInvitation extends Invitation {
  token_hash: string;
  workspace_name: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function throwInvitationUnauthorized(): never {
  throw new InvitationError('Only Workspace Owners can invite members.', 403);
}

async function verifyInvitationOwner(input: CreateInvitationInput): Promise<void> {
  if (isSupabaseConfigured()) {
    let session: Awaited<ReturnType<typeof getCurrentSession>>;
    try {
      session = await getCurrentSession();
    } catch {
      throwInvitationUnauthorized();
    }

    if (
      !session ||
      !session.hasActiveMembership ||
      session.role !== 'Owner' ||
      session.userId !== input.actorUserId ||
      session.workspace?.id !== input.workspaceId ||
      input.actorRole !== session.role
    ) {
      throwInvitationUnauthorized();
    }
    return;
  }

  let rawSession: string | null;
  try {
    rawSession =
      window.sessionStorage.getItem(PREVIEW_AUTH_KEY) ??
      window.localStorage.getItem(PREVIEW_AUTH_KEY);
  } catch {
    throwInvitationUnauthorized();
  }

  if (!rawSession) throwInvitationUnauthorized();

  let session: unknown;
  try {
    session = JSON.parse(rawSession);
  } catch {
    throwInvitationUnauthorized();
  }

  if (
    !isRecord(session) ||
    !isRecord(session.user) ||
    !isRecord(session.workspace) ||
    session.hasActiveMembership !== true ||
    session.role !== 'Owner' ||
    session.user.id !== input.actorUserId ||
    session.workspace.id !== input.workspaceId ||
    input.actorRole !== session.role
  ) {
    throwInvitationUnauthorized();
  }
}

async function hashToken(rawToken: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const bytes = new TextEncoder().encode(rawToken);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback deterministic hash for non-subtle environments
  let acc = 0;
  for (let i = 0; i < rawToken.length; i++) {
    acc = (acc * 31 + rawToken.charCodeAt(i)) >>> 0;
  }
  return `fallback-${acc.toString(16)}`;
}

function generateToken(): string {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const bytes = new Uint8Array(24);
    crypto.getRandomValues(bytes);
    return Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return `${Date.now().toString(16)}${Math.random().toString(16).slice(2)}`;
}

function normalizeStatus(invite: StoredPreviewInvitation): StoredPreviewInvitation {
  if (invite.status === 'Pending' && new Date(invite.expires_at) <= new Date()) {
    return { ...invite, status: 'Expired' };
  }
  return invite;
}

function getPreviewSeedInvitations(): StoredPreviewInvitation[] {
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  return [
    {
      id: 'inv-seed-1',
      workspace_id: '00000000-0000-0000-0000-000000000001',
      email: 'elena.rostova@clientflow.com',
      role: 'Member',
      invited_by: '00000000-0000-0000-0000-000000000101',
      token_hash: 'seed-hash-pending-1',
      workspace_name: 'ClientFlow Studio',
      status: 'Pending',
      expires_at: new Date(now + 5 * dayMs).toISOString(),
      created_at: new Date(now - 2 * dayMs).toISOString(),
    },
    {
      id: 'inv-seed-2',
      workspace_id: '00000000-0000-0000-0000-000000000001',
      email: 'maya.lin@clientflow.com',
      role: 'Member',
      invited_by: '00000000-0000-0000-0000-000000000101',
      token_hash: 'seed-hash-accepted-2',
      workspace_name: 'ClientFlow Studio',
      status: 'Accepted',
      expires_at: new Date(now - 10 * dayMs).toISOString(),
      created_at: new Date(now - 17 * dayMs).toISOString(),
    },
    {
      id: 'inv-seed-3',
      workspace_id: '00000000-0000-0000-0000-000000000001',
      email: 'sam.keller@clientflow.com',
      role: 'Member',
      invited_by: '00000000-0000-0000-0000-000000000101',
      token_hash: 'seed-hash-expired-3',
      workspace_name: 'ClientFlow Studio',
      status: 'Expired',
      expires_at: new Date(now - 4 * dayMs).toISOString(),
      created_at: new Date(now - 11 * dayMs).toISOString(),
    },
    {
      id: 'inv-seed-4',
      workspace_id: '00000000-0000-0000-0000-000000000001',
      email: 'chris.park@clientflow.com',
      role: 'Member',
      invited_by: '00000000-0000-0000-0000-000000000101',
      token_hash: 'seed-hash-revoked-4',
      workspace_name: 'ClientFlow Studio',
      status: 'Revoked',
      expires_at: new Date(now + 2 * dayMs).toISOString(),
      created_at: new Date(now - 5 * dayMs).toISOString(),
    },
  ];
}

function readPreviewInvitations(): StoredPreviewInvitation[] {
  let raw: string | null;
  try {
    raw = localStorage.getItem(PREVIEW_INVITATIONS_KEY);
  } catch (error) {
    throw new InvitationError(
      error instanceof Error
        ? `Unable to access demo invitation storage: ${error.message}`
        : 'Unable to access demo invitation storage.',
      500
    );
  }

  if (!raw) {
    const seeded = getPreviewSeedInvitations();
    writePreviewInvitations(seeded);
    return seeded;
  }

  let parsed: StoredPreviewInvitation[];
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) {
      throw new Error('Stored invitation data is not a list.');
    }
    parsed = value as StoredPreviewInvitation[];
  } catch (error) {
    throw new InvitationError(
      error instanceof Error
        ? `Unable to read demo invitations from this browser: ${error.message}`
        : 'Unable to read demo invitations from this browser.',
      500
    );
  }

  const normalized = parsed.map(normalizeStatus);
  writePreviewInvitations(normalized);
  return normalized;
}

function writePreviewInvitations(invitations: StoredPreviewInvitation[]): void {
  try {
    localStorage.setItem(PREVIEW_INVITATIONS_KEY, JSON.stringify(invitations));
  } catch (error) {
    throw new InvitationError(
      error instanceof Error
        ? `Unable to save the demo invitation in this browser: ${error.message}`
        : 'Unable to save the demo invitation in this browser.',
      500
    );
  }
}

function stripTokenHash(record: StoredPreviewInvitation): Invitation {
  const { token_hash: _hash, workspace_name: _ws, ...invitation } = record;
  return invitation;
}

async function extractEdgeFunctionError(
  error: unknown,
  fallbackMessage: string
): Promise<{ message: string; statusCode: number }> {
  const context = (error as { context?: Response } | null)?.context;
  if (context && typeof context.json === 'function') {
    try {
      const payload = (await context.clone().json()) as { error?: string };
      return {
        message: payload.error || fallbackMessage,
        statusCode: context.status || 400,
      };
    } catch {
      return {
        message: (error as Error)?.message || fallbackMessage,
        statusCode: context.status || 400,
      };
    }
  }

  return {
    message: error instanceof Error ? error.message : fallbackMessage,
    statusCode: 400,
  };
}

/**
 * Lists browser-stored demo invitations (Workspace Owner only).
 */
export async function listWorkspaceInvitations(
  workspaceId: string,
  actorRole: WorkspaceRole
): Promise<Invitation[]> {
  if (actorRole !== 'Owner') {
    throw new InvitationError('Only Workspace Owners can view workspace invitations.', 403);
  }

  return readPreviewInvitations()
    .filter((inv) => inv.workspace_id === workspaceId)
    .map(stripTokenHash);
}

/**
 * Creates a browser-stored demo invitation (Workspace Owner only).
 */
export async function createInvitation(
  input: CreateInvitationInput
): Promise<CreateInvitationResult> {
  await verifyInvitationOwner(input);

  if (input.requestedRole && input.requestedRole !== 'Member') {
    throw new InvitationError('V1 invitations are restricted to Team Members only.', 400);
  }

  const normalizedEmail = input.email.trim().toLowerCase();
  if (!EMAIL_PATTERN.test(normalizedEmail)) {
    throw new InvitationError('Enter a valid email address.', 400);
  }

  const membersRaw = localStorage.getItem(PREVIEW_MEMBERS_KEY);
  if (membersRaw) {
    const members = JSON.parse(membersRaw) as WorkspaceMember[];
    const existingMember = members.some(
      (m) =>
        m.workspace_id === input.workspaceId &&
        m.profile?.email.toLowerCase() === normalizedEmail
    );
    if (existingMember) {
      throw new InvitationError('This user is already a workspace member.', 409);
    }
  } else if (
    normalizedEmail === 'owner@clientflow.studio' ||
    normalizedEmail === 'member@clientflow.studio'
  ) {
    throw new InvitationError('This user is already a workspace member.', 409);
  }

  const invitations = readPreviewInvitations();
  const duplicatePending = invitations.some(
    (inv) =>
      inv.workspace_id === input.workspaceId &&
      inv.email.toLowerCase() === normalizedEmail &&
      inv.status === 'Pending'
  );
  if (duplicatePending) {
    throw new InvitationError(
      'A pending invitation already exists for this email address.',
      409
    );
  }

  const rawToken = generateToken();
  const tokenHash = await hashToken(rawToken);
  const nowIso = new Date().toISOString();
  const expiresAt = new Date(
    Date.now() + INVITATION_EXPIRY_DAYS * 24 * 60 * 60 * 1000
  ).toISOString();

  const stored: StoredPreviewInvitation = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    workspace_id: input.workspaceId,
    email: normalizedEmail,
    role: 'Member',
    job_title: input.jobTitle?.trim() || undefined,
    invited_by: input.actorUserId,
    token_hash: tokenHash,
    workspace_name: 'ClientFlow Studio',
    status: 'Pending',
    expires_at: expiresAt,
    created_at: nowIso,
  };

  writePreviewInvitations([stored, ...invitations]);
  return {
    invitation: stripTokenHash(stored),
    previewAcceptUrl: `/invitations/accept?token=${encodeURIComponent(rawToken)}`,
  };
}

/**
 * Revokes a Pending workspace invitation (Workspace Owner only).
 */
export async function revokeInvitation({
  workspaceId,
  invitationId,
  actorRole,
}: {
  workspaceId: string;
  invitationId: string;
  actorRole: WorkspaceRole;
}): Promise<Invitation> {
  if (actorRole !== 'Owner') {
    throw new InvitationError('Only Workspace Owners can revoke invitations.', 403);
  }

  const invitations = readPreviewInvitations();
  const target = invitations.find(
    (inv) => inv.id === invitationId && inv.workspace_id === workspaceId
  );
  if (!target) {
    throw new InvitationError('Invitation not found.', 404);
  }
  if (target.status !== 'Pending') {
    throw new InvitationError('Only pending invitations can be revoked.', 400);
  }

  const updated: StoredPreviewInvitation = { ...target, status: 'Revoked' };
  writePreviewInvitations(
    invitations.map((inv) => (inv.id === invitationId ? updated : inv))
  );
  return stripTokenHash(updated);
}

/**
 * Renews a Pending or Expired demo invitation with a 7-day expiry (Owner only).
 */
export async function resendInvitation({
  workspaceId,
  invitationId,
  actorRole,
}: {
  workspaceId: string;
  invitationId: string;
  actorRole: WorkspaceRole;
}): Promise<CreateInvitationResult> {
  if (actorRole !== 'Owner') {
    throw new InvitationError('Only Workspace Owners can renew demo invitations.', 403);
  }

  const invitations = readPreviewInvitations();
  const target = invitations.find(
    (inv) => inv.id === invitationId && inv.workspace_id === workspaceId
  );
  if (!target) {
    throw new InvitationError('Invitation not found.', 404);
  }
  if (target.status !== 'Pending' && target.status !== 'Expired') {
    throw new InvitationError('Only pending or expired demo invitations can be renewed.', 400);
  }

  const nowIso = new Date().toISOString();
  const expiresAt = new Date(
    Date.now() + INVITATION_EXPIRY_DAYS * 24 * 60 * 60 * 1000
  ).toISOString();

  const updated: StoredPreviewInvitation = {
    ...target,
    status: 'Pending',
    expires_at: expiresAt,
    created_at: nowIso,
  };

  writePreviewInvitations(
    invitations.map((inv) => (inv.id === invitationId ? updated : inv))
  );

  return { invitation: stripTokenHash(updated) };
}

/**
 * Validates an invitation token before rendering the acceptance form.
 */
export async function validateInvitationToken(
  rawToken: string
): Promise<InvitationPreviewDetails> {
  const token = rawToken.trim();
  if (!token) {
    throw new InvitationError('Invitation token is missing.', 400);
  }

  const tokenHash = await hashToken(token);
  const invitations = readPreviewInvitations();
  const invite = invitations.find((item) => item.token_hash === tokenHash);

  if (invite) {
    if (invite.status === 'Revoked') {
      throw new InvitationError('This invitation has been revoked by the Workspace Owner.', 410);
    }
    if (invite.status === 'Accepted') {
      throw new InvitationError('This invitation has already been accepted.', 409);
    }
    if (invite.status === 'Expired') {
      throw new InvitationError('This invitation has expired.', 410);
    }

    return {
      email: invite.email,
      role: invite.role,
      workspaceName: invite.workspace_name,
      expiresAt: invite.expires_at,
    };
  }

  if (!isSupabaseConfigured()) {
    throw new InvitationError('This invitation link is invalid.', 404);
  }

  const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/accept-invitation?token=${encodeURIComponent(token)}`;
  const response = await fetch(url, {
    headers: {
      apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
    },
  });

  const payload = (await response.json()) as Partial<InvitationPreviewDetails> & {
    error?: string;
  };
  if (!response.ok || !payload.email) {
    throw new InvitationError(payload.error || 'Invalid invitation link.', response.status);
  }

  return {
    email: payload.email,
    role: 'Member',
    workspaceName: payload.workspaceName ?? 'ClientFlow Workspace',
    expiresAt: payload.expiresAt ?? '',
  };
}

/**
 * Completes invitation acceptance and grants Team Member membership.
 */
export async function acceptInvitation({
  token,
  fullName,
  password,
}: {
  token: string;
  fullName: string;
  password: string;
}): Promise<{ workspaceName: string; email: string }> {
  const trimmedToken = token.trim();
  const trimmedName = fullName.trim();

  if (!trimmedToken) {
    throw new InvitationError('Invitation token is required.', 400);
  }
  if (!trimmedName || password.length < 8) {
    throw new InvitationError(
      'Full name and a password of at least 8 characters are required.',
      400
    );
  }

  const tokenHash = await hashToken(trimmedToken);
  const invitations = readPreviewInvitations();
  const invite = invitations.find((item) => item.token_hash === tokenHash);

  if (invite) {
    if (invite.status !== 'Pending') {
      throw new InvitationError('This invitation is no longer valid.', 400);
    }

    const updatedInvite: StoredPreviewInvitation = { ...invite, status: 'Accepted' };
    writePreviewInvitations(
      invitations.map((item) => (item.id === invite.id ? updatedInvite : item))
    );

    const existingRaw = localStorage.getItem(PREVIEW_MEMBERS_KEY);
    const currentMembers: WorkspaceMember[] = existingRaw
      ? (JSON.parse(existingRaw) as WorkspaceMember[])
      : [];

    const alreadyInList = currentMembers.some(
      (m) =>
        m.workspace_id === invite.workspace_id &&
        m.profile?.email.toLowerCase() === invite.email.toLowerCase()
    );

    if (!alreadyInList) {
      const userId = `invited-${Date.now()}`;
      const newMember: WorkspaceMember = {
        id: `member-${Date.now()}`,
        workspace_id: invite.workspace_id,
        user_id: userId,
        role: 'Member',
        status: 'Active',
        job_title: invite.job_title,
        created_at: new Date().toISOString(),
        profile: {
          id: userId,
          full_name: trimmedName,
          email: invite.email,
          created_at: new Date().toISOString(),
        },
      };
      localStorage.setItem(
        PREVIEW_MEMBERS_KEY,
        JSON.stringify([...currentMembers, newMember])
      );

      const acceptedRaw = localStorage.getItem(PREVIEW_ACCEPTED_USERS_KEY);
      const acceptedUsers = acceptedRaw ? (JSON.parse(acceptedRaw) as unknown[]) : [];
      localStorage.setItem(
        PREVIEW_ACCEPTED_USERS_KEY,
        JSON.stringify([
          ...acceptedUsers,
          {
            user: newMember.profile,
            password,
            workspace: {
              id: invite.workspace_id,
              name: invite.workspace_name,
              created_at: '2026-01-01T00:00:00.000Z',
            },
            role: 'Member',
          },
        ])
      );
    }

    return {
      workspaceName: invite.workspace_name,
      email: invite.email,
    };
  }

  if (!isSupabaseConfigured()) {
    throw new InvitationError('This invitation is no longer valid.', 400);
  }

  const supabase = getSupabaseClient();
  const { data, error } = await supabase.functions.invoke<{
    accepted?: boolean;
    workspaceName?: string;
    email?: string;
    error?: string;
  }>('accept-invitation', {
    body: {
      token: trimmedToken,
      fullName: trimmedName,
      password,
    },
  });

  if (error || !data?.accepted) {
    if (error) {
      const parsed = await extractEdgeFunctionError(error, 'Unable to accept invitation.');
      throw new InvitationError(parsed.message, parsed.statusCode);
    }
    throw new InvitationError(data?.error || 'Unable to accept invitation.', 400);
  }

  return {
    workspaceName: data.workspaceName ?? 'ClientFlow Workspace',
    email: data.email ?? '',
  };
}
