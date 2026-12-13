import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useMemo, type ReactNode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';
import { ProtectedRoute } from '../components/auth/ProtectedRoute';
import { ToastProvider } from '../components/ui';
import { AuthProvider } from '../hooks/useAuth';
import { ThemeProvider } from '../hooks/useTheme';
import * as invitationService from '../services/invitationService';
import { AcceptInvitationPage } from './AcceptInvitationPage';
import { InviteMemberPage } from './InviteMemberPage';
import { TeamPage } from './TeamPage';

vi.mock('../lib/supabase', () => ({
  getSupabaseClient: vi.fn(),
  isSupabaseConfigured: () => false,
}));

vi.mock('../hooks/useAuth', () => ({
  AuthProvider: ({ children }: { children: ReactNode }) => children,
  useAuth: () => {
    const stored = window.localStorage.getItem('clientflow-preview-auth');
    return useMemo(() => {
      const session = stored ? JSON.parse(stored) : null;
      return {
        user: session?.user ?? null,
        workspace: session?.workspace ?? null,
        role: session?.role ?? null,
        status: session ? 'authenticated' : 'unauthenticated',
        logout: vi.fn(),
      };
    }, [stored]);
  },
}));

function setSession(role: 'Owner' | 'Member') {
  localStorage.setItem(
    'clientflow-preview-auth',
    JSON.stringify({
      user: {
        id:
          role === 'Owner'
            ? '00000000-0000-0000-0000-000000000101'
            : '00000000-0000-0000-0000-000000000102',
        full_name: role === 'Owner' ? 'Alex Morgan' : 'Jordan Lee',
        email: role === 'Owner' ? 'owner@clientflow.studio' : 'member@clientflow.studio',
        created_at: '2026-01-01T00:00:00.000Z',
      },
      workspace: {
        id: '00000000-0000-0000-0000-000000000001',
        name: 'ClientFlow Studio',
        created_at: '2026-01-01T00:00:00.000Z',
      },
      role,
      hasActiveMembership: true,
    })
  );
}

function renderInvitationRoutes(initialRoute: string) {
  return render(
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={[initialRoute]}>
            <Routes>
              <Route path="/invitations/accept" element={<AcceptInvitationPage />} />
              <Route path="/login" element={<h1>Login Screen</h1>} />
              <Route element={<ProtectedRoute />}>
                <Route path="/team" element={<TeamPage />} />
                <Route element={<ProtectedRoute requiredRole="Owner" redirectToOnDenied="/team" />}>
                  <Route path="/team/invitations/new" element={<InviteMemberPage />} />
                </Route>
              </Route>
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

describe('Stage 6 Member Invitations & Role Enforcement', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('allows Owner to create a Team Member invitation on /team/invitations/new (AC-11, AC-12)', async () => {
    setSession('Owner');
    renderInvitationRoutes('/team/invitations/new');

    expect(await screen.findByRole('heading', { name: 'Invite Member' })).toBeInTheDocument();
    expect(screen.getByText('Team Member')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Invitee email address/i), {
      target: { value: 'newdesigner@agency.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create demo invitation' }));

    expect(await screen.findAllByText('Demo invitation created')).not.toHaveLength(0);
    expect(screen.getByText('newdesigner@agency.com')).toBeInTheDocument();
    expect(screen.getByText('Pending')).toBeInTheDocument();
    expect(localStorage.getItem('clientflow-preview-invitations')).toContain(
      'newdesigner@agency.com'
    );
  });

  it('rejects invalid email and duplicate member or pending invitations (AC-13, AC-14)', async () => {
    setSession('Owner');
    renderInvitationRoutes('/team/invitations/new');

    await screen.findByRole('heading', { name: 'Invite Member' });

    // Invalid email
    fireEvent.change(screen.getByLabelText(/Invitee email address/i), {
      target: { value: 'not-an-email' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create demo invitation' }));
    expect(await screen.findByText('Enter a valid email address.')).toBeInTheDocument();

    // Existing member
    fireEvent.change(screen.getByLabelText(/Invitee email address/i), {
      target: { value: 'member@clientflow.studio' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create demo invitation' }));
    expect(
      await screen.findByText('This user is already a workspace member.')
    ).toBeInTheDocument();

    // Duplicate pending invitation
    fireEvent.change(screen.getByLabelText(/Invitee email address/i), {
      target: { value: 'repeat@agency.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create demo invitation' }));
    expect(await screen.findAllByText('Demo invitation created')).not.toHaveLength(0);

    fireEvent.change(screen.getByLabelText(/Invitee email address/i), {
      target: { value: 'repeat@agency.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create demo invitation' }));
    expect(
      await screen.findByText(
        'A pending invitation already exists for this email address.'
      )
    ).toBeInTheDocument();
  });

  it('allows Owner to view and revoke pending invitations on /team (AC-14b)', async () => {
    setSession('Owner');
    await invitationService.createInvitation({
      workspaceId: '00000000-0000-0000-0000-000000000001',
      actorUserId: '00000000-0000-0000-0000-000000000101',
      actorRole: 'Owner',
      email: 'pending@agency.com',
    });

    renderInvitationRoutes('/team');

    expect(await screen.findByText('Invitations (5)')).toBeInTheDocument();
    expect(screen.getAllByText('pending@agency.com')).toHaveLength(2);

    const pendingRow = screen
      .getAllByText('pending@agency.com')
      .map((entry) => entry.closest('tr'))
      .find((row) => Boolean(row?.querySelector('button')));
    expect(pendingRow).not.toBeNull();
    const revokeBtn = Array.from(pendingRow!.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Revoke')
    );
    expect(revokeBtn).toBeDefined();
    fireEvent.click(revokeBtn!);

    const confirmBtn = await screen.findByRole('button', { name: 'Revoke invitation' });
    fireEvent.click(confirmBtn);

    expect(await screen.findAllByText('Revoked')).not.toHaveLength(0);
  });

  it('blocks Team Member from /team invitations, /team/invitations/new, and service requests (AC-15, AC-16, AC-17)', async () => {
    setSession('Member');
    renderInvitationRoutes('/team');

    expect(await screen.findByText('Workspace members (5)')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Invite member' })).not.toBeInTheDocument();
    expect(screen.queryByText(/Invitations \(/i)).not.toBeInTheDocument();

    await expect(
      invitationService.createInvitation({
        workspaceId: '00000000-0000-0000-0000-000000000001',
        actorUserId: '00000000-0000-0000-0000-000000000102',
        actorRole: 'Owner',
        email: 'hacker@agency.com',
      })
    ).rejects.toThrow(/Only Workspace Owners can invite members/i);

    expect(localStorage.getItem('clientflow-preview-invitations')).toBeNull();
    expect(screen.queryByText('hacker@agency.com')).not.toBeInTheDocument();

    await expect(
      invitationService.listWorkspaceInvitations(
        '00000000-0000-0000-0000-000000000001',
        'Member'
      )
    ).rejects.toThrow(/Only Workspace Owners can view workspace invitations/i);
  });

  it('denies invitation creation when the current role is missing or invalid', async () => {
    for (const role of [undefined, 'Administrator']) {
      setSession('Owner');
      const session = JSON.parse(localStorage.getItem('clientflow-preview-auth')!);
      if (role === undefined) {
        delete session.role;
      } else {
        session.role = role;
      }
      localStorage.setItem('clientflow-preview-auth', JSON.stringify(session));

      await expect(
        invitationService.createInvitation({
          workspaceId: '00000000-0000-0000-0000-000000000001',
          actorUserId: '00000000-0000-0000-0000-000000000101',
          actorRole: 'Owner',
          email: 'unverified@agency.com',
        })
      ).rejects.toMatchObject({ statusCode: 403 });
      expect(localStorage.getItem('clientflow-preview-invitations')).toBeNull();

      localStorage.clear();
      sessionStorage.clear();
    }
  });

  it('validates and accepts a valid invitation at /invitations/accept (AC-14c) and rejects revoked tokens (AC-14d)', async () => {
    setSession('Owner');
    const result = await invitationService.createInvitation({
      workspaceId: '00000000-0000-0000-0000-000000000001',
      actorUserId: '00000000-0000-0000-0000-000000000101',
      actorRole: 'Owner',
      email: 'invited@agency.com',
    });

    const token = result.previewAcceptUrl!.split('token=')[1];
    renderInvitationRoutes(`/invitations/accept?token=${token}`);

    expect(await screen.findByText('ClientFlow Studio')).toBeInTheDocument();
    expect(screen.getByText('invited@agency.com')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/^Full name/i), {
      target: { value: 'Taylor Reed' },
    });
    fireEvent.change(screen.getByLabelText(/^Create password/i), {
      target: { value: 'Password123!' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Accept invitation' }));

    expect(await screen.findByText('Invitation accepted')).toBeInTheDocument();

    // Revoked / invalid token rejection
    const revokedInvite = await invitationService.createInvitation({
      workspaceId: '00000000-0000-0000-0000-000000000001',
      actorUserId: '00000000-0000-0000-0000-000000000101',
      actorRole: 'Owner',
      email: 'revoked@agency.com',
    });
    await invitationService.revokeInvitation({
      workspaceId: '00000000-0000-0000-0000-000000000001',
      invitationId: revokedInvite.invitation.id,
      actorRole: 'Owner',
    });

    const revokedToken = revokedInvite.previewAcceptUrl!.split('token=')[1];
    cleanup();
    renderInvitationRoutes(`/invitations/accept?token=${revokedToken}`);

    expect(
      await screen.findByText('This invitation has been revoked by the Workspace Owner.')
    ).toBeInTheDocument();
  });
});
