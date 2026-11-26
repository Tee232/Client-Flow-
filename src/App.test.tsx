import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from './App';
import { ToastProvider } from './components/ui';
import { AuthProvider } from './hooks/useAuth';
import { ThemeProvider } from './hooks/useTheme';

function renderApp(initialEntries = ['/dashboard']) {
  return render(
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={initialEntries}>
            <App />
          </MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

async function loginThroughForm(email: string, password: string, rememberMe = true) {
  await screen.findByRole('heading', { name: 'Welcome back' });
  fireEvent.change(screen.getByLabelText(/^Work email/i), {
    target: { value: email },
  });
  fireEvent.change(screen.getByLabelText(/^Password/i), {
    target: { value: password },
  });
  const rememberCheckbox = screen.getByLabelText(/^Remember me/i) as HTMLInputElement;
  if (rememberCheckbox.checked !== rememberMe) {
    fireEvent.click(rememberCheckbox);
  }
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
}

describe('Stage 2 authentication, route protection, and shell integration', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    document.documentElement.classList.remove('dark');
    document.documentElement.removeAttribute('data-theme');
  });

  it('redirects unauthenticated users from protected pages to /login (AC-03)', async () => {
    renderApp(['/dashboard']);

    expect(
      await screen.findByRole('heading', { name: 'Welcome back' })
    ).toBeInTheDocument();
    expect(screen.getByText('Sign in to your ClientFlow workspace')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Less chasing updates. More creating great work.' })
    ).toBeInTheDocument();
    expect(screen.getByAltText('ClientFlow')).toBeInTheDocument();
  });

  it('supports password visibility toggle and Remember me persistence', async () => {
    renderApp(['/login']);

    await screen.findByRole('heading', { name: 'Welcome back' });
    const passwordInput = screen.getByLabelText(/^Password/i) as HTMLInputElement;
    expect(passwordInput.type).toBe('password');

    fireEvent.click(screen.getByRole('button', { name: 'Show password' }));
    expect(passwordInput.type).toBe('text');
    fireEvent.click(screen.getByRole('button', { name: 'Hide password' }));
    expect(passwordInput.type).toBe('password');

    // Sign in without Remember me -> stores session in sessionStorage only
    await loginThroughForm('owner@clientflow.studio', 'Password123!', false);
    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
    expect(sessionStorage.getItem('clientflow-preview-auth')).not.toBeNull();
    expect(localStorage.getItem('clientflow-preview-auth')).toBeNull();
  });

  it('rejects invalid login credentials and stays on /login (AC-02)', async () => {
    renderApp(['/login']);
    await loginThroughForm('owner@clientflow.studio', 'wrong-password');

    expect(await screen.findByRole('alert')).toHaveTextContent(/Invalid email or password/i);
    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
  });

  it('logs in Workspace Owner, redirects to /dashboard, and allows /team/invitations/new (AC-01)', async () => {
    renderApp(['/login']);
    await loginThroughForm('owner@clientflow.studio', 'Password123!');

    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
    expect(screen.getAllByText('Alex Morgan').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Workspace Owner').length).toBeGreaterThanOrEqual(1);

    // Simulate direct browser navigation with persisted session
    cleanup();
    renderApp(['/team/invitations/new']);
    expect(await screen.findByRole('heading', { name: 'Invite Member' })).toBeInTheDocument();
  });

  it('denies Team Member direct access to /team/invitations/new and redirects to /team (AC-16)', async () => {
    renderApp(['/login']);
    await loginThroughForm('member@clientflow.studio', 'Password123!');

    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();

    // Simulate direct browser navigation to restricted route
    cleanup();
    renderApp(['/team/invitations/new']);
    expect(await screen.findByRole('heading', { name: 'Team' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(/Access denied/i);
  });

  it('blocks users without an active workspace membership from accessing workspace pages', async () => {
    renderApp(['/login']);
    await loginThroughForm('nomember@clientflow.studio', 'Password123!');

    expect(await screen.findByText('Workspace access required')).toBeInTheDocument();
  });

  it('handles forgot password and password reset validation and submission (AC-03b)', async () => {
    renderApp(['/forgot-password']);

    await screen.findByRole('heading', { name: 'Forgot password' });

    // Validate email format before checking domain
    fireEvent.change(screen.getByLabelText(/^Work email/i), {
      target: { value: 'invalid-email-format' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Send reset link' }));
    expect(await screen.findByText('Enter a valid email address.')).toBeInTheDocument();

    // tolu@gmail.com — should fail
    fireEvent.change(screen.getByLabelText(/^Work email/i), {
      target: { value: 'tolu@gmail.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Send reset link' }));
    expect(
      await screen.findByText('Please use your ClientFlow work email (e.g. name@clientflow.com).')
    ).toBeInTheDocument();

    // tolu@yahoo.com — should fail
    fireEvent.change(screen.getByLabelText(/^Work email/i), {
      target: { value: 'tolu@yahoo.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Send reset link' }));
    expect(
      await screen.findByText('Please use your ClientFlow work email (e.g. name@clientflow.com).')
    ).toBeInTheDocument();

    // tolu@clientflow.com — should pass
    fireEvent.change(screen.getByLabelText(/^Work email/i), {
      target: { value: 'tolu@clientflow.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Send reset link' }));

    expect(await screen.findByText('Recovery instructions sent')).toBeInTheDocument();

    cleanup();
    renderApp(['/reset-password']);
    await screen.findByRole('heading', { name: 'Reset password' });

    fireEvent.change(screen.getByLabelText(/^New password/i), {
      target: { value: 'NewSecret123!' },
    });
    fireEvent.change(screen.getByLabelText(/^Confirm new password/i), {
      target: { value: 'Mismatch123!' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Update password' }));

    expect(await screen.findByText('Passwords do not match.')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/^Confirm new password/i), {
      target: { value: 'NewSecret123!' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Update password' }));

    expect(await screen.findByText('Password updated')).toBeInTheDocument();
  });

  it('displays account profile & role and terminates session on logout (AC-21, AC-22)', async () => {
    renderApp(['/login']);
    await loginThroughForm('owner@clientflow.studio', 'Password123!');

    await screen.findByRole('heading', { name: 'Dashboard' });
    fireEvent.click(screen.getByRole('link', { name: 'Account' }));

    expect(await screen.findByRole('heading', { name: 'Account' })).toBeInTheDocument();
    expect(screen.getByText('owner@clientflow.studio')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Log out' }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    });
    expect(localStorage.getItem('clientflow-preview-auth')).toBeNull();
  });

  it('preserves authenticated theme switching and sidebar collapse inside AppShell', async () => {
    renderApp(['/login']);
    await loginThroughForm('owner@clientflow.studio', 'Password123!');

    await screen.findByRole('heading', { name: 'Dashboard' });

    fireEvent.click(screen.getAllByRole('button', { name: 'Dark' })[0]);
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');

    fireEvent.click(screen.getByRole('button', { name: 'Collapse sidebar' }));
    expect(screen.getByRole('button', { name: 'Expand sidebar' })).toBeInTheDocument();
  });
});
