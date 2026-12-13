import rlsSql from '../../supabase/migrations/006_create_rls_policies.sql?raw';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '../App';
import { ToastProvider } from '../components/ui';
import { AuthProvider } from '../hooks/useAuth';
import { ThemeProvider } from '../hooks/useTheme';
import * as supabaseModule from '../lib/supabase';
import * as authService from '../services/authService';
import {
  InvitationError,
  createInvitation,
  listWorkspaceInvitations,
  revokeInvitation,
  validateInvitationToken,
} from '../services/invitationService';
import {
  createProject,
  deleteProject,
  getProjectById,
  updateProject,
} from '../services/projectService';
import { removeWorkspaceMember } from '../services/teamService';

const WORKSPACE_A = '00000000-0000-0000-0000-000000000001';
const WORKSPACE_B = '00000000-0000-0000-0000-000000000099';
const OWNER_ID = '00000000-0000-0000-0000-000000000101';
const MEMBER_ID = '00000000-0000-0000-0000-000000000102';

function setStoredSession(role: 'Owner' | 'Member' | null) {
  if (!role) {
    localStorage.removeItem('clientflow-preview-auth');
    return;
  }

  localStorage.setItem(
    'clientflow-preview-auth',
    JSON.stringify({
      user: {
        id: role === 'Owner' ? OWNER_ID : MEMBER_ID,
        full_name: role === 'Owner' ? 'Alex Morgan' : 'Jordan Lee',
        email:
          role === 'Owner'
            ? 'owner@clientflow.studio'
            : 'member@clientflow.studio',
        created_at: '2026-01-01T00:00:00.000Z',
      },
      workspace: {
        id: WORKSPACE_A,
        name: 'ClientFlow Studio',
        created_at: '2026-01-01T00:00:00.000Z',
      },
      role,
      hasActiveMembership: true,
    })
  );
}

function renderRoute(route: string) {
  return render(
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={[route]}>
            <App />
          </MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

describe('Stage 7 Security & Permission Matrix Verification', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    vi.restoreAllMocks();
    vi.spyOn(supabaseModule, 'isSupabaseConfigured').mockReturnValue(false);
  });

  it('redirects unauthenticated requests across all protected routes to /login (AC-03)', async () => {
    setStoredSession(null);

    const protectedRoutes = [
      '/dashboard',
      '/projects',
      '/projects/10000000-0000-0000-0000-000000000001',
      '/team',
      '/team/invitations/new',
      '/account',
    ];

    for (const route of protectedRoutes) {
      cleanup();
      renderRoute(route);
      expect(
        await screen.findByRole('heading', { name: 'Welcome back' })
      ).toBeInTheDocument();
    }
  });

  it('prevents Team Members from accessing /team/invitations/new directly (AC-16)', async () => {
    setStoredSession('Member');
    renderRoute('/team/invitations/new');

    expect(await screen.findByRole('heading', { name: 'Team' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(/Access denied/i);
    expect(screen.queryByRole('heading', { name: 'Invite Member' })).not.toBeInTheDocument();
  });

  it('rejects Team Member invitation operations at service level with 403 (AC-17)', async () => {
    setStoredSession('Member');
    await expect(
      createInvitation({
        workspaceId: WORKSPACE_A,
        actorUserId: MEMBER_ID,
        actorRole: 'Owner',
        email: 'teammate@agency.com',
      })
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(localStorage.getItem('clientflow-preview-invitations')).toBeNull();
    expect(sessionStorage.getItem('clientflow-preview-invitations')).toBeNull();

    await expect(
      listWorkspaceInvitations(WORKSPACE_A, 'Member')
    ).rejects.toMatchObject({ statusCode: 403 });

    await expect(
      revokeInvitation({
        workspaceId: WORKSPACE_A,
        invitationId: 'inv-1',
        actorRole: 'Member',
      })
    ).rejects.toMatchObject({ statusCode: 403 });
  });

  it('enforces V1 Member-only invitation role constraint even for Owners', async () => {
    setStoredSession('Owner');
    await expect(
      createInvitation({
        workspaceId: WORKSPACE_A,
        actorUserId: OWNER_ID,
        actorRole: 'Owner',
        email: 'secondowner@agency.com',
        requestedRole: 'Owner',
      })
    ).rejects.toBeInstanceOf(InvitationError);
  });

  it('stores only hashed tokens and never exposes raw tokens in invitation records', async () => {
    setStoredSession('Owner');
    const result = await createInvitation({
      workspaceId: WORKSPACE_A,
      actorUserId: OWNER_ID,
      actorRole: 'Owner',
      email: 'secure@agency.com',
    });

    const rawToken = new URLSearchParams(
      result.previewAcceptUrl!.split('?')[1]
    ).get('token')!;

    expect(rawToken).toBeTruthy();
    const storedRaw = localStorage.getItem('clientflow-preview-invitations')!;
    expect(storedRaw).not.toContain(rawToken);
    expect(JSON.stringify(result.invitation)).not.toContain('token_hash');

    const details = await validateInvitationToken(rawToken);
    expect(details.email).toBe('secure@agency.com');
    expect(details.role).toBe('Member');

    // Invalid token must fail
    await expect(validateInvitationToken('tampered-token')).rejects.toMatchObject({
      statusCode: 404,
    });
  });

  it('enforces workspace isolation and prevents Team Member project/member privilege escalation (AC-08, AC-19)', async () => {
    expect(
      await getProjectById(WORKSPACE_B, '10000000-0000-0000-0000-000000000001')
    ).toBeNull();

    await expect(
      deleteProject(WORKSPACE_A, '10000000-0000-0000-0000-000000000001', 'Member')
    ).rejects.toThrow(/Only Workspace Owners can delete projects/i);

    await expect(
      createProject({
        workspaceId: WORKSPACE_A,
        actorRole: 'Member',
        name: 'Blocked',
        client_name: 'Client',
        description: '',
        status: 'Not started',
        progress: 0,
        due_date: '2026-12-30',
        assigned_to: null,
      })
    ).rejects.toThrow(/Only Workspace Owners can create projects/i);

    await expect(
      updateProject({
        workspaceId: WORKSPACE_A,
        projectId: '10000000-0000-0000-0000-000000000004',
        actorUserId: MEMBER_ID,
        actorRole: 'Member',
        status: 'In progress',
      })
    ).rejects.toThrow(/do not have permission/i);

    await expect(
      removeWorkspaceMember({
        workspaceId: WORKSPACE_A,
        memberId: '20000000-0000-0000-0000-000000000001',
        actorUserId: OWNER_ID,
        actorRole: 'Owner',
      })
    ).rejects.toThrow(/Workspace Owners cannot be removed/i);
  });

  it('stores Owner invitations locally without invoking Supabase when configured', async () => {
    setStoredSession('Owner');
    vi.spyOn(supabaseModule, 'isSupabaseConfigured').mockReturnValue(true);
    vi.spyOn(authService, 'getCurrentSession').mockResolvedValue({
      userId: OWNER_ID,
      email: 'owner@clientflow.studio',
      role: 'Owner',
      profile: {
        id: OWNER_ID,
        full_name: 'Alex Morgan',
        email: 'owner@clientflow.studio',
        role: 'owner',
        created_at: '2026-01-01T00:00:00.000Z',
      },
      workspace: {
        id: WORKSPACE_A,
        name: 'ClientFlow Studio',
        created_at: '2026-01-01T00:00:00.000Z',
      },
      hasActiveMembership: true,
    });
    const mockInvoke = vi.fn();
    vi.spyOn(supabaseModule, 'getSupabaseClient').mockReturnValue({
      functions: { invoke: mockInvoke },
    } as never);

    const result = await createInvitation({
      workspaceId: WORKSPACE_A,
      actorUserId: OWNER_ID,
      actorRole: 'Owner',
      email: 'target@agency.com',
    });

    expect(result.invitation).toMatchObject({
      workspace_id: WORKSPACE_A,
      email: 'target@agency.com',
      status: 'Pending',
    });
    expect(localStorage.getItem('clientflow-preview-invitations')).toContain('target@agency.com');
    expect(mockInvoke).not.toHaveBeenCalled();
  });

  it('includes database RLS policies blocking Member invitation access and self-role escalation (AC-18, AC-20)', () => {
    expect(rlsSql).toContain('ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY');
    expect(rlsSql).toContain('is_workspace_owner(workspace_id)');
    expect(rlsSql).toContain('workspace_members_no_role_update');
    expect(rlsSql).toContain('invitations_insert_owner_only');
    expect(rlsSql).toContain('enforce_member_project_update_columns');
    expect(rlsSql).toContain('enforce_invitation_immutable_columns');
  });
});
