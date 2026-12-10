import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '../components/ui';
import { AuthProvider } from '../hooks/useAuth';
import { ThemeProvider } from '../hooks/useTheme';
import { AuthError, type AuthSessionData } from '../services/authService';
import { LoginPage } from './LoginPage';

const authMocks = vi.hoisted(() => ({
  signIn: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock('../services/authService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../services/authService')>();
  return {
    ...actual,
    signIn: authMocks.signIn,
    signOut: authMocks.signOut,
  };
});

function createSession(role: 'Owner' | 'Member'): AuthSessionData {
  const isOwner = role === 'Owner';
  return {
    userId: isOwner ? 'owner-id' : 'member-id',
    email: isOwner ? 'creativeowner@clientflow.com' : 'teammember@clientflow.com',
    role,
    profile: {
      id: isOwner ? 'owner-id' : 'member-id',
      full_name: isOwner ? 'Alex Morgan' : 'Jordan Lee',
      email: isOwner ? 'creativeowner@clientflow.com' : 'teammember@clientflow.com',
      role: isOwner ? 'owner' : 'member',
      created_at: '2026-01-01T00:00:00.000Z',
    },
    workspace: {
      id: 'workspace-id',
      name: 'ClientFlow Studio',
      created_at: '2026-01-01T00:00:00.000Z',
    },
    hasActiveMembership: true,
  };
}

function renderLogin() {
  return render(
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={['/login']}>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/dashboard" element={<h1>Dashboard reached</h1>} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

async function submitAs(role: 'Owner' | 'Member', accountRole: 'Owner' | 'Member') {
  authMocks.signIn.mockResolvedValue(createSession(accountRole));
  renderLogin();
  await screen.findByRole('heading', { name: 'Welcome back' });
  fireEvent.change(screen.getByLabelText(/^Work email/i), {
    target: { value: accountRole === 'Owner' ? 'creativeowner@clientflow.com' : 'teammember@clientflow.com' },
  });
  fireEvent.change(screen.getByLabelText(/^Password/i), {
    target: { value: 'Password123!' },
  });
  fireEvent.click(screen.getByRole('button', { name: role === 'Owner' ? /Creative Owner/ : /Team Member/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
}

describe('Supabase login role selection', () => {
  beforeEach(() => {
    localStorage.clear();
    authMocks.signIn.mockReset();
    authMocks.signOut.mockReset().mockResolvedValue(undefined);
  });

  afterEach(cleanup);

  it('requires a role selection before contacting authentication', async () => {
    renderLogin();
    fireEvent.click(await screen.findByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Please choose how you are logging in.'
    );
    expect(authMocks.signIn).not.toHaveBeenCalled();
  });

  it('routes a Creative Owner selected as Creative Owner to the dashboard', async () => {
    await submitAs('Owner', 'Owner');
    expect(await screen.findByRole('heading', { name: 'Dashboard reached' })).toBeInTheDocument();
    expect(authMocks.signIn).toHaveBeenCalledWith(
      'creativeowner@clientflow.com',
      'Password123!',
      false
    );
    expect(authMocks.signOut).not.toHaveBeenCalled();
  });

  it('routes a Team Member selected as Team Member to the dashboard', async () => {
    await submitAs('Member', 'Member');
    expect(await screen.findByRole('heading', { name: 'Dashboard reached' })).toBeInTheDocument();
    expect(authMocks.signOut).not.toHaveBeenCalled();
  });

  it('signs out a Member selected as Creative Owner and shows the role correction', async () => {
    await submitAs('Owner', 'Member');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This account is a team member account. Please select Team Member to log in.'
    );
    await waitFor(() => expect(authMocks.signOut).toHaveBeenCalledOnce());
    expect(screen.queryByRole('heading', { name: 'Dashboard reached' })).not.toBeInTheDocument();
  });

  it('signs out an Owner selected as Team Member and shows the role correction', async () => {
    await submitAs('Member', 'Owner');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This account is a creative owner account. Please select Creative Owner to log in.'
    );
    await waitFor(() => expect(authMocks.signOut).toHaveBeenCalledOnce());
  });

  it('shows the same generic message for an incorrect password', async () => {
    authMocks.signIn.mockRejectedValue(new AuthError('Invalid email or password.'));
    renderLogin();
    fireEvent.change(await screen.findByLabelText(/^Work email/i), {
      target: { value: 'creativeowner@clientflow.com' },
    });
    fireEvent.change(screen.getByLabelText(/^Password/i), {
      target: { value: 'wrong-password' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Creative Owner/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password.');
    expect(screen.queryByText(/email is incorrect|password is incorrect/i)).not.toBeInTheDocument();
    expect(authMocks.signOut).not.toHaveBeenCalled();
  });

  it('clears the selection error when a role card is selected', async () => {
    renderLogin();
    fireEvent.click(await screen.findByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Please choose how you are logging in.'
    );

    fireEvent.click(screen.getByRole('button', { name: /Creative Owner/ }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
