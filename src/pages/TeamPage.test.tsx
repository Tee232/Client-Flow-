import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useMemo } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';
import { ToastProvider } from '../components/ui';
import { ThemeProvider } from '../hooks/useTheme';
import { TeamPage } from './TeamPage';

vi.mock('../lib/supabase', () => ({
  getSupabaseClient: vi.fn(),
  isSupabaseConfigured: () => false,
}));

vi.mock('../hooks/useWorkspace', () => ({
  useWorkspace: () => {
    const stored = window.localStorage.getItem('clientflow-preview-auth');
    return useMemo(() => {
      const session = stored ? JSON.parse(stored) : null;
      return {
        user: session?.user ?? null,
        workspace: session?.workspace ?? null,
        role: session?.role ?? null,
        isLoading: false,
      };
    }, [stored]);
  },
}));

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
        <ToastProvider>
          <Routes>
            <Route path="/team" element={<TeamPage />} />
          </Routes>
        </ToastProvider>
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

    const page = renderTeamPage();

    expect(await screen.findByText('Workspace members (5)')).toBeInTheDocument();
    expect(screen.getByText('Alex Morgan')).toBeInTheDocument();
    expect(screen.getByText('Jordan Lee')).toBeInTheDocument();
    expect(screen.getByText('Priya Nair')).toBeInTheDocument();
    expect(screen.getByText('Invitations (4)')).toBeInTheDocument();
    expect(screen.getAllByText('elena.rostova@clientflow.com')).toHaveLength(2);

    fireEvent.click(screen.getByRole('button', { name: /invite member/i }));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Invite team member')).toBeInTheDocument();

    fireEvent.change(within(dialog).getByLabelText(/work email address/i), {
      target: { value: 'nina@clientflow.com' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: /create demo invitation/i }));

    expect(
      await within(dialog).findByText(/demo invitation created for nina@clientflow\.com/i),
    ).toBeInTheDocument();
    expect(screen.getByText('Invitations (5)')).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Done' }));

    const ninaEntries = screen.getAllByText('nina@clientflow.com');
    expect(ninaEntries).toHaveLength(2);
    const rosterRow = ninaEntries
      .map((entry) => entry.closest('tr'))
      .find((row) => row?.textContent?.includes('Pending invitation'));
    expect(rosterRow).toBeDefined();
    expect(within(rosterRow!).getByText('Pending')).toBeInTheDocument();
    expect(JSON.parse(window.localStorage.getItem(INVITATIONS_STORAGE_KEY) || '[]')).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ email: 'nina@clientflow.com', status: 'Pending' }),
      ]),
    );

    fireEvent.change(screen.getByLabelText(/^status$/i), {
      target: { value: 'Pending' },
    });
    expect(screen.getAllByText('nina@clientflow.com')).toHaveLength(2);

    page.unmount();
    renderTeamPage();
    expect(await screen.findAllByText('nina@clientflow.com')).toHaveLength(2);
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
    fireEvent.click(screen.getByRole('menuitem', { name: 'Deactivate' }));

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
    fireEvent.click(screen.getByRole('menuitem', { name: 'Remove' }));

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

    // Renew expired demo invitation
    const expiredRow = screen.getByText('sam.keller@clientflow.com').closest('tr');
    expect(expiredRow).not.toBeNull();
    fireEvent.click(within(expiredRow!).getByRole('button', { name: 'Renew' }));

    await waitFor(() => {
      const stored = JSON.parse(window.localStorage.getItem(INVITATIONS_STORAGE_KEY) || '[]');
      const sam = stored.find(
        (i: { email: string }) => i.email === 'sam.keller@clientflow.com',
      );
      expect(sam?.status).toBe('Pending');
    });

    // Revoke pending invitation
    const pendingRow = screen
      .getAllByText('elena.rostova@clientflow.com')
      .map((entry) => entry.closest('tr'))
      .find((row) => Boolean(row?.querySelector('button')));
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
    fireEvent.click(screen.getAllByRole('button', { name: /Actions for/ })[0]);
    expect(screen.getByRole('menuitem', { name: 'View' })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'Edit' })).not.toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'Remove' })).not.toBeInTheDocument();
  });
});
