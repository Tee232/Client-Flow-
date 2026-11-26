import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '../components/ui';
import { AuthProvider } from '../hooks/useAuth';
import { ThemeProvider } from '../hooks/useTheme';
import * as teamService from '../services/teamService';
import { TeamPage } from './TeamPage';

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

function renderTeamPage() {
  return render(
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={['/team']}>
            <Routes>
              <Route path="/team" element={<TeamPage />} />
              <Route
                path="/team/invitations/new"
                element={<h1>Invite Member Route</h1>}
              />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

describe('Stage 5 Team Management', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('displays workspace members, roles, and Owner Invite member action (AC-09, AC-10)', async () => {
    setSession('Owner');
    renderTeamPage();

    expect(await screen.findByText('Workspace members (2)')).toBeInTheDocument();
    expect(screen.getByText('Alex Morgan')).toBeInTheDocument();
    expect(screen.getByText('owner@clientflow.studio')).toBeInTheDocument();
    expect(screen.getByText('Jordan Lee')).toBeInTheDocument();
    expect(screen.getByText('member@clientflow.studio')).toBeInTheDocument();

    const inviteBtn = screen.getByRole('button', { name: 'Invite member' });
    expect(inviteBtn).toBeInTheDocument();

    // Owner sees Remove button for Team Member but not for self/Owner
    expect(screen.getByRole('button', { name: 'Remove Jordan Lee' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Remove Alex Morgan' })).not.toBeInTheDocument();

    fireEvent.click(inviteBtn);
    expect(
      await screen.findByRole('heading', { name: 'Invite Member Route' })
    ).toBeInTheDocument();
  });

  it('hides Invite member and member-removal controls for Team Members (AC-15)', async () => {
    setSession('Member');
    renderTeamPage();

    expect(await screen.findByText('Workspace members (2)')).toBeInTheDocument();
    expect(screen.getByText('Alex Morgan')).toBeInTheDocument();
    expect(screen.getByText('Jordan Lee')).toBeInTheDocument();

    expect(screen.queryByRole('button', { name: 'Invite member' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Remove/i })).not.toBeInTheDocument();
  });

  it('allows Owner to remove a Team Member and blocks unauthorized Team Member removal', async () => {
    setSession('Owner');
    renderTeamPage();

    const removeBtn = await screen.findByRole('button', { name: 'Remove Jordan Lee' });
    fireEvent.click(removeBtn);

    expect(
      screen.getByRole('dialog', { name: 'Remove team member' })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Remove member' }));

    expect(await screen.findByText('Workspace members (1)')).toBeInTheDocument();
    expect(screen.queryByText('Jordan Lee')).not.toBeInTheDocument();

    await expect(
      teamService.removeWorkspaceMember({
        workspaceId: '00000000-0000-0000-0000-000000000001',
        memberId: '20000000-0000-0000-0000-000000000001',
        actorUserId: '00000000-0000-0000-0000-000000000102',
        actorRole: 'Member',
      })
    ).rejects.toThrow(/Only Workspace Owners can remove workspace members/i);
  });
});
