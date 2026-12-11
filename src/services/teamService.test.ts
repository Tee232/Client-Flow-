import { beforeEach, describe, expect, it, vi } from 'vitest';

const supabaseMocks = vi.hoisted(() => ({
  configured: true,
  client: {
    from: vi.fn(),
  },
}));

vi.mock('../lib/supabase', () => ({
  getSupabaseClient: () => supabaseMocks.client,
  isSupabaseConfigured: () => supabaseMocks.configured,
}));

import { listWorkspaceMembers } from './teamService';

function createQuery(response: unknown) {
  const query = {
    select: vi.fn(() => query),
    eq: vi.fn(() => query),
    order: vi.fn(async () => response),
  };
  return query;
}

describe('listWorkspaceMembers', () => {
  beforeEach(() => {
    localStorage.clear();
    supabaseMocks.configured = true;
    supabaseMocks.client.from.mockReset();
  });

  it('uses the workspace membership role and maps Supabase profiles', async () => {
    const query = createQuery({
      data: [
        {
          id: 'membership-1',
          workspace_id: 'workspace-1',
          user_id: 'owner-1',
          role: 'Owner',
          job_title: 'Creative Director',
          created_at: '2026-01-01T00:00:00.000Z',
          profiles: {
            id: 'owner-1',
            full_name: 'Alex Morgan',
            email: 'alex@clientflow.com',
            created_at: '2026-01-01T00:00:00.000Z',
          },
        },
      ],
      error: null,
    });
    supabaseMocks.client.from.mockReturnValue(query);

    const members = await listWorkspaceMembers('workspace-1');

    expect(supabaseMocks.client.from).toHaveBeenCalledWith('workspace_members');
    expect(members[0]).toMatchObject({
      role: 'Owner',
      job_title: 'Creative Director',
      profile: { email: 'alex@clientflow.com' },
    });
  });

  it('retries without the optional job title column when the database schema lacks it', async () => {
    const missingColumnQuery = createQuery({
      data: null,
      error: { code: 'PGRST204', message: "Column 'job_title' was not found." },
    });
    const baseQuery = createQuery({
      data: [
        {
          id: 'membership-2',
          workspace_id: 'workspace-1',
          user_id: 'member-1',
          role: 'Member',
          created_at: '2026-01-02T00:00:00.000Z',
          profiles: {
            id: 'member-1',
            full_name: 'Jordan Lee',
            email: 'jordan@clientflow.com',
            created_at: '2026-01-02T00:00:00.000Z',
          },
        },
      ],
      error: null,
    });
    supabaseMocks.client.from
      .mockReturnValueOnce(missingColumnQuery)
      .mockReturnValueOnce(baseQuery);

    const members = await listWorkspaceMembers('workspace-1');

    expect(supabaseMocks.client.from).toHaveBeenCalledTimes(2);
    expect(members[0]).toMatchObject({
      role: 'Member',
      profile: { full_name: 'Jordan Lee' },
    });
    expect(members[0].job_title).toBeUndefined();
  });

  it('surfaces the Supabase error when the membership query itself cannot load', async () => {
    const query = createQuery({
      data: null,
      error: { code: 'PGRST205', message: 'workspace_members table is missing.' },
    });
    supabaseMocks.client.from.mockReturnValue(query);

    await expect(listWorkspaceMembers('workspace-1')).rejects.toThrow(
      'Failed to load workspace members (PGRST205): workspace_members table is missing.'
    );
    expect(supabaseMocks.client.from).toHaveBeenCalledTimes(1);
  });
});
