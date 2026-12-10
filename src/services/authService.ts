import {
  getSupabaseClient as createSupabaseClient,
  isSupabaseConfigured,
} from '../lib/supabase';
import type { Profile, Workspace, WorkspaceRole } from '../types';

export interface AuthSessionData {
  userId: string;
  email: string;
  role: WorkspaceRole | null;
  profile: Profile;
  workspace: Workspace | null;
  hasActiveMembership: boolean;
}

export class AuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthError';
  }
}

const REMEMBERED_EMAIL_KEY = 'clientflow_remembered_email';

function getSupabaseClient() {
  if (!isSupabaseConfigured()) {
    throw new AuthError('Authentication service is not configured.');
  }
  return createSupabaseClient();
}

async function fetchSupabaseSessionData(userId: string, email: string): Promise<AuthSessionData> {
  const client = getSupabaseClient();
  const { data: profileData, error: profileError } = await client
    .from('profiles')
    .select('id, full_name, email, role')
    .eq('id', userId)
    .maybeSingle();

  if (profileError) {
    throw new AuthError('Unable to verify your account role. Please try again.');
  }
  if (!profileData || (profileData.role !== 'owner' && profileData.role !== 'member')) {
    throw new AuthError('Unable to verify your account role. Please contact your workspace owner.');
  }

  const role: WorkspaceRole = profileData.role === 'owner' ? 'Owner' : 'Member';
  const { data: membershipData, error: membershipError } = await client
    .from('workspace_members')
    .select('workspace_id, workspaces(id, name)')
    .eq('user_id', userId)
    .limit(1)
    .maybeSingle();

  if (membershipError) {
    throw new AuthError(
      'Unable to load your workspace. Confirm the Supabase migrations are applied and your account has workspace membership.'
    );
  }

  const workspaceRecord = membershipData?.workspaces;
  const workspaceData = Array.isArray(workspaceRecord) ? workspaceRecord[0] : workspaceRecord;
  const workspace = workspaceData
    ? {
        id: workspaceData.id,
        name: workspaceData.name,
        created_at: workspaceData.created_at ?? '',
      }
    : null;

  const profile: Profile = {
    id: profileData.id,
    full_name: profileData.full_name ?? '',
    email: profileData.email ?? email,
    role: profileData.role,
    created_at: profileData.created_at ?? new Date().toISOString(),
  };

  return {
    userId,
    email,
    role,
    profile,
    workspace,
    hasActiveMembership: Boolean(membershipData),
  };
}

async function clearUnverifiedSession() {
  const client = getSupabaseClient();
  const { error } = await client.auth.signOut({ scope: 'local' });
  if (error) {
    throw new AuthError('Unable to clear the unverified session. Please try again.');
  }
}

export async function getCurrentSession(): Promise<AuthSessionData | null> {
  if (!isSupabaseConfigured()) return null;

  const client = getSupabaseClient();
  const { data, error } = await client.auth.getSession();
  if (error || !data.session?.user) return null;

  try {
    return await fetchSupabaseSessionData(data.session.user.id, data.session.user.email ?? '');
  } catch (sessionError) {
    await clearUnverifiedSession();
    throw sessionError;
  }
}

export async function signIn(
  email: string,
  password: string,
  rememberMe = false,
): Promise<AuthSessionData> {
  const client = getSupabaseClient();
  const normalizedEmail = email.trim().toLowerCase();
  const { data, error } = await client.auth.signInWithPassword({
    email: normalizedEmail,
    password,
  });

  if (error) {
    const status = (error as { status?: number }).status;
    if (status !== 400 && status !== 401) {
      throw new AuthError('Unable to sign in. Please try again.');
    }
    throw new AuthError('Invalid email or password.');
  }
  if (!data.user) throw new AuthError('Invalid email or password.');

  if (rememberMe) {
    persistRememberedEmail(normalizedEmail, true);
  } else {
    persistRememberedEmail('', false);
  }

  try {
    return await fetchSupabaseSessionData(data.user.id, data.user.email ?? normalizedEmail);
  } catch (sessionError) {
    await clearUnverifiedSession();
    throw sessionError;
  }
}

export async function requestPasswordReset(email: string): Promise<void> {
  const client = getSupabaseClient();
  const redirectTo = `${window.location.origin}/reset-password`;
  const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo });
  if (error) throw new AuthError('Unable to send a password reset email. Please try again.');
}

export async function updatePassword(password: string): Promise<void> {
  const client = getSupabaseClient();
  const { error } = await client.auth.updateUser({ password });
  if (error) throw new AuthError('Unable to update your password. Please try again.');
}

export async function updateAccountProfile(updates: {
  full_name?: string;
  phone?: string;
  department?: string;
  job_title?: string;
}): Promise<AuthSessionData> {
  const client = getSupabaseClient();
  const { data: userData, error: userError } = await client.auth.getUser();
  if (userError || !userData.user) {
    throw new AuthError('You must be signed in to update your profile.');
  }

  const { error: profileError } = await client
    .from('profiles')
    .update({
      ...(updates.full_name === undefined ? {} : { full_name: updates.full_name }),
      ...(updates.phone === undefined ? {} : { phone: updates.phone }),
      ...(updates.department === undefined ? {} : { department: updates.department }),
      ...(updates.job_title === undefined ? {} : { job_title: updates.job_title }),
    })
    .eq('id', userData.user.id);

  if (profileError) throw new AuthError('Unable to update your profile. Please try again.');
  return fetchSupabaseSessionData(userData.user.id, userData.user.email ?? '');
}

export async function changeAccountPassword(currentPassword: string, newPassword: string): Promise<void> {
  const client = getSupabaseClient();
  const { data: userData, error: userError } = await client.auth.getUser();
  if (userError || !userData.user?.email) {
    throw new AuthError('You must be signed in to change your password.');
  }

  const { error: verificationError } = await client.auth.signInWithPassword({
    email: userData.user.email,
    password: currentPassword,
  });
  if (verificationError) throw new AuthError('Current password is incorrect.');

  await updatePassword(newPassword);
}

export async function signOut(): Promise<void> {
  if (!isSupabaseConfigured()) return;
  const { error } = await getSupabaseClient().auth.signOut({ scope: 'local' });
  if (error) throw new AuthError('Unable to sign out. Please try again.');
}

export function getRememberedEmail(): string | null {
  try {
    return localStorage.getItem(REMEMBERED_EMAIL_KEY);
  } catch {
    return null;
  }
}

export function persistRememberedEmail(email: string, rememberMe: boolean): void {
  try {
    if (rememberMe && email) {
      localStorage.setItem(REMEMBERED_EMAIL_KEY, email);
    } else {
      localStorage.removeItem(REMEMBERED_EMAIL_KEY);
    }
  } catch {
    // Remembering an email is optional when storage is unavailable.
  }
}

export function subscribeToAuthChanges(
  onChange: (session: AuthSessionData | null) => void,
): { unsubscribe: () => void } {
  if (!isSupabaseConfigured()) return { unsubscribe: () => {} };

  const { data: authListener } = getSupabaseClient().auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_OUT' || !session?.user) {
      onChange(null);
      return;
    }

    if (event !== 'TOKEN_REFRESHED') return;

    void fetchSupabaseSessionData(session.user.id, session.user.email ?? '')
      .then(onChange)
      .catch((error: unknown) => {
        console.error('Unable to validate the authenticated profile.', error);
        onChange(null);
        void clearUnverifiedSession().catch((signOutError) => {
          console.error('Unable to clear an unverified authentication session.', signOutError);
        });
      });
  });

  return { unsubscribe: () => authListener.subscription.unsubscribe() };
}
