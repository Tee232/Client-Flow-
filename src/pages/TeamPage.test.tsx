import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '../components/ui';
import { AuthProvider } from '../hooks/useAuth';
import { ThemeProvider } from '../hooks/useTheme';
import { TeamPage } from './TeamPage';

const SESSION_STORAGE_KEY = 'clientflow-preview-auth';
const MEMBERS_STORAGE_KEY = 'clientflow-preview-members';
const INVITATIONS_STORAGE_KEY = 'clientflow-preview-invitations';

function setSession(role: 'Owner' | 'Member') {
  window.localStorage.setItem(
    SESSION_STORAGE_KEY,
    JSON.stringify({
      user: {
        id:
          role === 'Owner'
            ? '00000000-0000-0000-0000-000000000101'
            : '00000000-0000-0000-0000-000000000102',
        email: role === 'Owner' ? 'alex@clientflow.com' : 'jordan@clientflow.com',
        full_name: role === 'Owner' ? 'Alex Morgan' : 'Jordan Lee',
        created_at: '2026-01-01T00:00:00.000Z',
      },
      workspace: {
        id: '00000000-0000-0000-0000-000000000001',
        name: 'ClientFlow Studio',
        created_at: '2026-01-01T00:00:00.000Z',
      },
      role,
      hasActiveMembership: true,
    }),
  );
}

function renderTeamPage() {
  return render(
    <MemoryRouter initialEntries={['/team']}>
      <ThemeProvider>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route path="/team" element={<TeamPage />} />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </ThemeProvider>
    </MemoryRouter>,
  );
}

describe('TeamPage', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders seeded team members, invitations, and Invite member drawer for Owner', async () => {
    setSession('Owner');

    renderTeamPage();

    expect(await screen.findByText('Workspace members (5)')).toBeInTheDocument();
    expect(screen.getByText('Alex Morgan')).toBeInTheDocument();
    expect(screen.getByText('Jordan Lee')).toBeInTheDocument();
    expect(screen.getByText('Priya Nair')).toBeInTheDocument();
    expect(screen.getByText('Invitations (4)')).toBeInTheDocument();
    expect(screen.getByText('elena.rostova@clientflow.com')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /invite member/i }));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Invite team member')).toBeInTheDocument();

    fireEvent.change(within(dialog).getByLabelText(/work email address/i), {
      target: { value: 'nina@clientflow.com' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: /send invitation/i }));

    expect(
      await within(dialog).findByText(/invitation sent to nina@clientflow\.com/i),
    ).toBeInTheDocument();
    expect(screen.getByText('Invitations (5)')).toBeInTheDocument();
  });

  it('supports searching and filtering members by role and status', async () => {
    setSession('Owner');

    renderTeamPage();
    expect(await screen.findByText('Workspace members (5)')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/search members/i), {
      target: { value: 'priya' },
    });
    expect(screen.getByText('Workspace members (1)')).toBeInTheDocument();
    expect(screen.getByText('Priya Nair')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/search members/i), {
      target: { value: '' },
    });
    fireEvent.change(screen.getByLabelText(/^status$/i), {
      target: { value: 'Deactivated' },
    });
    expect(screen.getByText('Workspace members (1)')).toBeInTheDocument();
    expect(screen.getByText('Priya Nair')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/^status$/i), {
      target: { value: 'All' },
    });
    fireEvent.change(screen.getByLabelText(/^role$/i), {
      target: { value: 'Owner' },
    });
    expect(screen.getByText('Workspace members (1)')).toBeInTheDocument();
    expect(screen.getByText('Alex Morgan')).toBeInTheDocument();
  });

  it('allows Owner to view details, edit, deactivate, and remove a member via drawers', async () => {
    setSession('Owner');

    renderTeamPage();
    expect(await screen.findByText('Jordan Lee')).toBeInTheDocument();

    // Open Member Details drawer
    fireEvent.click(screen.getByText('Jordan Lee'));
    let dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Member details')).toBeInTheDocument();

    // Open Edit Member drawer from details
    fireEvent.click(within(dialog).getByRole('button', { name: 'Edit member' }));
    dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Edit team member')).toBeInTheDocument();

    const nameInput = within(dialog).getByLabelText(/full name/i);
    fireEvent.change(nameInput, { target: { value: 'Jordan Updated' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Jordan Updated')).toBeInTheDocument();

    // Deactivate member via row action menu
    fireEvent.click(screen.getByRole('button', { name: 'Actions for Jordan Updated' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Deactivate member' }));

    dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Deactivate team member')).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Deactivate' }));

    await waitFor(() => {
      const stored = JSON.parse(window.localStorage.getItem(MEMBERS_STORAGE_KEY) || '[]');
      const jordan = stored.find(
        (m: { profile?: { full_name?: string } }) => m.profile?.full_name === 'Jordan Updated',
      );
      expect(jordan?.status).toBe('Deactivated');
    });

    // Remove member via row action menu
    fireEvent.click(screen.getByRole('button', { name: 'Actions for Jordan Updated' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Remove member' }));

    dialog = await screen.findByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Remove member' }));

    await waitFor(() => {
      expect(screen.queryByText('Jordan Updated')).not.toBeInTheDocument();
    });
  });

  it('allows Owner to resend and revoke invitations', async () => {
    setSession('Owner');

    renderTeamPage();
    expect(await screen.findByText('Invitations (4)')).toBeInTheDocument();

    // Resend expired invitation
    const expiredRow = screen.getByText('sam.keller@clientflow.com').closest('tr');
    expect(expiredRow).not.toBeNull();
    fireEvent.click(within(expiredRow!).getByRole('button', { name: 'Resend' }));

    await waitFor(() => {
      const stored = JSON.parse(window.localStorage.getItem(INVITATIONS_STORAGE_KEY) || '[]');
      const sam = stored.find(
        (i: { email: string }) => i.email === 'sam.keller@clientflow.com',
      );
      expect(sam?.status).toBe('Pending');
    });

    // Revoke pending invitation
    const pendingRow = screen.getByText('elena.rostova@clientflow.com').closest('tr');
    expect(pendingRow).not.toBeNull();
    fireEvent.click(within(pendingRow!).getByRole('button', { name: 'Revoke' }));

    const dialog = await screen.findByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Revoke invitation' }));

    await waitFor(() => {
      const stored = JSON.parse(window.localStorage.getItem(INVITATIONS_STORAGE_KEY) || '[]');
      const elena = stored.find(
        (i: { email: string }) => i.email === 'elena.rostova@clientflow.com',
      );
      expect(elena?.status).toBe('Revoked');
    });
  });

  it('hides Invite button, owner actions, and invitations card from Team Members', async () => {
    setSession('Member');
    renderTeamPage();

    expect(await screen.findByText('Workspace members (5)')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /invite member/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/Invitations \(/)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Actions for/ })).not.toBeInTheDocument();
  });
});
