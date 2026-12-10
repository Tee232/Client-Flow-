import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthError, signIn } from './authService';

const supabaseMocks = vi.hoisted(() => ({
  client: {
    auth: {
      signInWithPassword: vi.fn(),
      signOut: vi.fn(),
    },
    from: vi.fn(),
  },
  profile: null as null | Record<string, string>,
  membership: null as null | Record<string, unknown>,
}));

vi.mock('../lib/supabase', () => ({
  getSupabaseClient: () => supabaseMocks.client,
  isSupabaseConfigured: () => true,
}));

function createQuery(data: unknown) {
  const query = {
    select: vi.fn(() => query),
    eq: vi.fn(() => query),
    limit: vi.fn(() => query),
    maybeSingle: vi.fn(async () => ({ data, error: null })),
  };
  return query;
}

describe('Supabase auth profile lookup', () => {
  beforeEach(() => {
    localStorage.clear();
    supabaseMocks.profile = {
      id: 'member-id',
      full_name: 'Jordan Lee',
      email: 'teammember@clientflow.com',
      role: 'member',
      phone: '',
      department: '',
      job_title: 'Designer',
      created_at: '2026-01-01T00:00:00.000Z',
    };
    supabaseMocks.membership = {
      workspace_id: 'workspace-id',
      workspaces: {
        id: 'workspace-id',
        name: 'ClientFlow Studio',
        created_at: '2026-01-01T00:00:00.000Z',
      },
    };
    supabaseMocks.client.auth.signInWithPassword.mockReset().mockResolvedValue({
      data: {
        user: {
          id: 'member-id',
          email: 'teammember@clientflow.com',
          user_metadata: { role: 'owner' },
        },
      },
      error: null,
    });
    supabaseMocks.client.auth.signOut.mockReset().mockResolvedValue({ error: null });
    const profileQuery = createQuery(supabaseMocks.profile);
    const membershipQuery = createQuery(supabaseMocks.membership);
    supabaseMocks.client.from.mockReset().mockImplementation((table: string) =>
      table === 'profiles' ? profileQuery : membershipQuery
    );
  });

  it('uses the role in profiles rather than user metadata or stored client state', async () => {
    localStorage.setItem('clientflow-preview-auth', JSON.stringify({ role: 'Owner' }));
    const session = await signIn('teammember@clientflow.com', 'Password123!');

    expect(supabaseMocks.client.from).toHaveBeenCalledWith('profiles');
    expect(session.role).toBe('Member');
    expect(session.profile.role).toBe('member');
    expect(supabaseMocks.client.auth.signOut).not.toHaveBeenCalled();
  });

  it('uses a generic message and does not query a profile when credentials are invalid', async () => {
    supabaseMocks.client.auth.signInWithPassword.mockResolvedValue({
      data: { user: null },
      error: { message: 'Invalid login credentials', status: 400 },
    });

    await expect(signIn('teammember@clientflow.com', 'wrong-password')).rejects.toEqual(
      new AuthError('Invalid email or password.')
    );
    expect(supabaseMocks.client.from).not.toHaveBeenCalled();
  });
});
