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
const PREVIEW_REMEMBERED_EMAIL_KEY = 'clientflow-remembered-email';
const PREVIEW_PASSWORDS_KEY = 'clientflow-preview-passwords';
const PREVIEW_PROFILE_UPDATES_KEY = 'clientflow-preview-profile-updates';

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
      id: '00000000-0000-0000-0000-000000000104',
      full_name: 'Alex Morgan',
      email: 'owner@clientflow.com',
      created_at: '2026-01-01T00:00:00.000Z',
    },
    password: 'Password123!',
    workspace: PREVIEW_WORKSPACE,
    role: 'Owner',
  },
  {
    user: {
      id: '00000000-0000-0000-0000-000000000105',
      full_name: 'Jordan Lee',
      email: 'member@clientflow.com',
      created_at: '2026-01-02T00:00:00.000Z',
    },
    password: 'Password123!',
    workspace: PREVIEW_WORKSPACE,
    role: 'Member',
  },
  {
    user: {
      id: '00000000-0000-0000-0000-000000000106',
      full_name: 'Tolu Oyebola',
      email: 'tolu@clientflow.com',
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

function getPasswordOverrides(): Record<string, string> {
  try {
    const raw = localStorage.getItem(PREVIEW_PASSWORDS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function getProfileOverrides(): Record<string, Partial<Profile>> {
  try {
    const raw = localStorage.getItem(PREVIEW_PROFILE_UPDATES_KEY);
    return raw ? (JSON.parse(raw) as Record<string, Partial<Profile>>) : {};
  } catch {
    return {};
  }
}

function getAllPreviewAccounts(): PreviewAccountRecord[] {
  const pwOverrides = getPasswordOverrides();
  const profileOverrides = getProfileOverrides();
  let base = previewAccounts;
  try {
    const raw = localStorage.getItem(PREVIEW_ACCEPTED_USERS_KEY);
    if (raw) {
      const accepted = JSON.parse(raw) as PreviewAccountRecord[];
      base = [...previewAccounts, ...accepted];
    }
  } catch {
    base = previewAccounts;
  }

  return base.map((record) => {
    const emailKey = record.user.email.toLowerCase();
    const profilePatch = profileOverrides[emailKey];
    const passwordOverride = pwOverrides[emailKey];
    return {
      ...record,
      password: passwordOverride ?? record.password,
      user: profilePatch ? { ...record.user, ...profilePatch } : record.user,
    };
  });
}

function getStoredPreviewSession(): AuthSessionData | null {
  try {
    const raw =
      localStorage.getItem(PREVIEW_STORAGE_KEY) ?? sessionStorage.getItem(PREVIEW_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AuthSessionData;
  } catch {
    return null;
  }
}

function setStoredPreviewSession(session: AuthSessionData | null, rememberMe = true): void {
  try {
    if (session) {
      const serialized = JSON.stringify(session);
      if (rememberMe) {
        localStorage.setItem(PREVIEW_STORAGE_KEY, serialized);
        sessionStorage.removeItem(PREVIEW_STORAGE_KEY);
      } else {
        sessionStorage.setItem(PREVIEW_STORAGE_KEY, serialized);
        localStorage.removeItem(PREVIEW_STORAGE_KEY);
      }
    } else {
      localStorage.removeItem(PREVIEW_STORAGE_KEY);
      sessionStorage.removeItem(PREVIEW_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
}

/**
 * Returns the remembered work email address if the user opted in previously.
 */
export function getRememberedEmail(): string {
  try {
    return localStorage.getItem(PREVIEW_REMEMBERED_EMAIL_KEY) ?? '';
  } catch {
    return '';
  }
}

function persistRememberedEmail(email: string, rememberMe: boolean): void {
  try {
    if (rememberMe) {
      localStorage.setItem(PREVIEW_REMEMBERED_EMAIL_KEY, email);
    } else {
      localStorage.removeItem(PREVIEW_REMEMBERED_EMAIL_KEY);
    }
  } catch {
    // Ignore storage errors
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
  password: string,
  rememberMe = true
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
    setStoredPreviewSession(session, rememberMe);
    persistRememberedEmail(normalizedEmail, rememberMe);
    return session;
  }

  persistRememberedEmail(normalizedEmail, rememberMe);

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
        const rawAccepted = localStorage.getItem(PREVIEW_ACCEPTED_USERS_KEY);
        if (rawAccepted) {
          const accepted = JSON.parse(rawAccepted) as PreviewAccountRecord[];
          let changed = false;
          for (const item of accepted) {
            if (item.user.email.toLowerCase() === recoveryEmail) {
              item.password = newPassword;
              changed = true;
            }
          }
          if (changed) {
            localStorage.setItem(PREVIEW_ACCEPTED_USERS_KEY, JSON.stringify(accepted));
          }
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
 * Updates the active user's profile fields (simulated in localStorage for preview mode).
 */
export async function updateAccountProfile(updates: {
  full_name: string;
  phone?: string;
  department?: string;
  job_title?: string;
}): Promise<AuthSessionData> {
  const trimmedName = updates.full_name.trim();
  if (!trimmedName) {
    throw new AuthError('Full name is required.');
  }

  if (!isSupabaseConfigured()) {
    const current = getStoredPreviewSession();
    if (!current) {
      throw new AuthError('No active session found.');
    }

    const updatedUser: Profile = {
      ...current.user,
      full_name: trimmedName,
      phone: updates.phone?.trim() || undefined,
      department: updates.department?.trim() || undefined,
      job_title: updates.job_title?.trim() || undefined,
    };

    const nextSession: AuthSessionData = {
      ...current,
      user: updatedUser,
    };

    const useLocalStorage = Boolean(localStorage.getItem(PREVIEW_STORAGE_KEY));
    setStoredPreviewSession(nextSession, useLocalStorage);

    try {
      const overrides = getProfileOverrides();
      overrides[updatedUser.email.toLowerCase()] = {
        full_name: updatedUser.full_name,
        phone: updatedUser.phone,
        department: updatedUser.department,
        job_title: updatedUser.job_title,
      };
      localStorage.setItem(PREVIEW_PROFILE_UPDATES_KEY, JSON.stringify(overrides));
    } catch {
      // Ignore storage errors
    }

    return nextSession;
  }

  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.updateUser({
    data: {
      full_name: trimmedName,
      phone: updates.phone?.trim(),
      department: updates.department?.trim(),
      job_title: updates.job_title?.trim(),
    },
  });
  if (error || !data.user) {
    throw new AuthError(error?.message || 'Unable to update profile.');
  }
  return fetchSupabaseSessionData(data.user.id, data.user.email ?? '');
}

/**
 * Changes the active user's password after verifying their current password.
 */
export async function changeAccountPassword(
  currentPassword: string,
  newPassword: string
): Promise<void> {
  if (!currentPassword) {
    throw new AuthError('Current password is required.');
  }
  if (!newPassword || newPassword.length < 8) {
    throw new AuthError('New password must be at least 8 characters.');
  }
  if (currentPassword === newPassword) {
    throw new AuthError('New password must be different from your current password.');
  }

  if (!isSupabaseConfigured()) {
    await new Promise((resolve) => setTimeout(resolve, 250));
    const currentSession = getStoredPreviewSession();
    if (!currentSession) {
      throw new AuthError('No active session found.');
    }

    const emailKey = currentSession.user.email.toLowerCase();
    const accounts = getAllPreviewAccounts();
    const matched = accounts.find((acc) => acc.user.email.toLowerCase() === emailKey);
    const expectedPassword = matched?.password ?? 'Password123!';

    if (currentPassword !== expectedPassword) {
      throw new AuthError('Current password is incorrect.');
    }

    try {
      const overrides = getPasswordOverrides();
      overrides[emailKey] = newPassword;
      localStorage.setItem(PREVIEW_PASSWORDS_KEY, JSON.stringify(overrides));
    } catch {
      // Ignore storage errors
    }
    return;
  }

  const supabase = getSupabaseClient();
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) {
    throw new AuthError(error.message || 'Unable to change password.');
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
