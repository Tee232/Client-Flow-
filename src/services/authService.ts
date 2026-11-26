import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';
import type { Profile, Workspace, WorkspaceRole } from '../types';

export interface AuthSessionData {
  user: Profile;
  workspace: Workspace | null;
  role: WorkspaceRole | null;
  hasActiveMembership: boolean;
}

export class AuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthError';
  }
}

// Pre-created local preview accounts used only when Supabase env vars are not configured yet.
const PREVIEW_STORAGE_KEY = 'clientflow-preview-auth';
const PREVIEW_RECOVERY_KEY = 'clientflow-preview-recovery';
const PREVIEW_ACCEPTED_USERS_KEY = 'clientflow-preview-accepted-users';

interface PreviewAccountRecord {
  user: Profile;
  password: string;
  workspace: Workspace | null;
  role: WorkspaceRole | null;
}

const PREVIEW_WORKSPACE: Workspace = {
  id: '00000000-0000-0000-0000-000000000001',
  name: 'ClientFlow Studio',
  created_at: '2026-01-01T00:00:00.000Z',
};

const INITIAL_PREVIEW_ACCOUNTS: PreviewAccountRecord[] = [
  {
    user: {
      id: '00000000-0000-0000-0000-000000000101',
      full_name: 'Alex Morgan',
      email: 'owner@clientflow.studio',
      created_at: '2026-01-01T00:00:00.000Z',
    },
    password: 'Password123!',
    workspace: PREVIEW_WORKSPACE,
    role: 'Owner',
  },
  {
    user: {
      id: '00000000-0000-0000-0000-000000000102',
      full_name: 'Jordan Lee',
      email: 'member@clientflow.studio',
      created_at: '2026-01-02T00:00:00.000Z',
    },
    password: 'Password123!',
    workspace: PREVIEW_WORKSPACE,
    role: 'Member',
  },
  {
    user: {
      id: '00000000-0000-0000-0000-000000000103',
      full_name: 'Unassigned User',
      email: 'nomember@clientflow.studio',
      created_at: '2026-01-03T00:00:00.000Z',
    },
    password: 'Password123!',
    workspace: null,
    role: null,
  },
];

const previewAccounts = INITIAL_PREVIEW_ACCOUNTS.map((item) => ({ ...item }));

function getAllPreviewAccounts(): PreviewAccountRecord[] {
  try {
    const raw = localStorage.getItem(PREVIEW_ACCEPTED_USERS_KEY);
    if (!raw) return previewAccounts;
    const accepted = JSON.parse(raw) as PreviewAccountRecord[];
    return [...previewAccounts, ...accepted];
  } catch {
    return previewAccounts;
  }
}

function getStoredPreviewSession(): AuthSessionData | null {
  try {
    const raw = localStorage.getItem(PREVIEW_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AuthSessionData;
  } catch {
    return null;
  }
}

function setStoredPreviewSession(session: AuthSessionData | null): void {
  try {
    if (session) {
      localStorage.setItem(PREVIEW_STORAGE_KEY, JSON.stringify(session));
    } else {
      localStorage.removeItem(PREVIEW_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
}

async function fetchSupabaseSessionData(
  userId: string,
  fallbackEmail: string
): Promise<AuthSessionData> {
  const supabase = getSupabaseClient();

  const { data: profileData, error: profileError } = await supabase
    .from('profiles')
    .select('id, full_name, email, created_at')
    .eq('id', userId)
    .maybeSingle();

  if (profileError) {
    throw new AuthError('Unable to load user profile.');
  }

  const { data: membershipData, error: membershipError } = await supabase
    .from('workspace_members')
    .select('workspace_id, role, workspaces ( id, name, created_at )')
    .eq('user_id', userId)
    .limit(1)
    .maybeSingle();

  if (membershipError) {
    throw new AuthError('Unable to verify workspace membership.');
  }

  const profile: Profile = profileData ?? {
    id: userId,
    full_name: fallbackEmail.split('@')[0] || 'User',
    email: fallbackEmail,
    created_at: new Date().toISOString(),
  };

  if (!membershipData) {
    return {
      user: profile,
      workspace: null,
      role: null,
      hasActiveMembership: false,
    };
  }

  const workspaceRecord = Array.isArray(membershipData.workspaces)
    ? membershipData.workspaces[0]
    : membershipData.workspaces;

  const role: WorkspaceRole = membershipData.role === 'Owner' ? 'Owner' : 'Member';

  return {
    user: profile,
    workspace: workspaceRecord ?? null,
    role,
    hasActiveMembership: Boolean(workspaceRecord),
  };
}

/**
 * Retrieves the currently authenticated user's session and workspace role.
 */
export async function getCurrentSession(): Promise<AuthSessionData | null> {
  if (!isSupabaseConfigured()) {
    return getStoredPreviewSession();
  }

  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session?.user) {
    return null;
  }

  return fetchSupabaseSessionData(
    data.session.user.id,
    data.session.user.email ?? ''
  );
}

/**
 * Authenticates a pre-created user using email and password.
 */
export async function signInWithPassword(
  email: string,
  password: string
): Promise<AuthSessionData> {
  const normalizedEmail = email.trim().toLowerCase();

  if (!isSupabaseConfigured()) {
    const match = getAllPreviewAccounts().find(
      (account) =>
        account.user.email.toLowerCase() === normalizedEmail &&
        account.password === password
    );

    if (!match) {
      throw new AuthError('Invalid email or password.');
    }

    const session: AuthSessionData = {
      user: match.user,
      workspace: match.workspace,
      role: match.role,
      hasActiveMembership: Boolean(match.workspace && match.role),
    };
    setStoredPreviewSession(session);
    return session;
  }

  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: normalizedEmail,
    password,
  });

  if (error || !data.user) {
    throw new AuthError(error?.message || 'Invalid email or password.');
  }

  return fetchSupabaseSessionData(data.user.id, data.user.email ?? normalizedEmail);
}

/**
 * Requests a password recovery email for an existing account.
 */
export async function requestPasswordReset(email: string): Promise<void> {
  const normalizedEmail = email.trim().toLowerCase();

  if (!isSupabaseConfigured()) {
    try {
      sessionStorage.setItem(PREVIEW_RECOVERY_KEY, normalizedEmail);
    } catch {
      // Ignore storage errors
    }
    return;
  }

  const supabase = getSupabaseClient();
  const redirectTo = `${window.location.origin}/reset-password`;
  const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
    redirectTo,
  });

  if (error) {
    throw new AuthError(error.message || 'Unable to send password recovery email.');
  }
}

/**
 * Updates the recovering user's password.
 */
export async function updatePassword(newPassword: string): Promise<void> {
  if (!isSupabaseConfigured()) {
    try {
      const recoveryEmail = sessionStorage.getItem(PREVIEW_RECOVERY_KEY);
      if (recoveryEmail) {
        const account = previewAccounts.find(
          (item) => item.user.email.toLowerCase() === recoveryEmail
        );
        if (account) {
          account.password = newPassword;
        }
        sessionStorage.removeItem(PREVIEW_RECOVERY_KEY);
      }
    } catch {
      // Ignore storage errors
    }
    return;
  }

  const supabase = getSupabaseClient();
  const { error } = await supabase.auth.updateUser({ password: newPassword });

  if (error) {
    throw new AuthError(error.message || 'Unable to reset password.');
  }
}

/**
 * Signs out the active user and clears session state.
 */
export async function signOut(): Promise<void> {
  if (!isSupabaseConfigured()) {
    setStoredPreviewSession(null);
    return;
  }

  const supabase = getSupabaseClient();
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new AuthError(error.message || 'Unable to sign out.');
  }
}

/**
 * Subscribes to external auth state changes (token refresh, expiry, or sign-out).
 */
export function subscribeToAuthChanges(
  onChange: (session: AuthSessionData | null) => void
): () => void {
  if (!isSupabaseConfigured()) {
    return () => {};
  }

  const supabase = getSupabaseClient();
  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange(async (_event, session) => {
    if (!session?.user) {
      onChange(null);
      return;
    }

    try {
      const sessionData = await fetchSupabaseSessionData(
        session.user.id,
        session.user.email ?? ''
      );
      onChange(sessionData);
    } catch {
      onChange(null);
    }
  });

  return () => subscription.unsubscribe();
}
