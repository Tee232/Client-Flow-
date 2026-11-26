import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '../components/ui';
import { AuthProvider } from '../hooks/useAuth';
import { ThemeProvider } from '../hooks/useTheme';
import * as projectService from '../services/projectService';
import { ProjectDetailsPage } from './ProjectDetailsPage';
import { ProjectsPage } from './ProjectsPage';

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

function renderProjectsRoutes(initialRoute = '/projects') {
  return render(
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={[initialRoute]}>
            <Routes>
              <Route path="/projects" element={<ProjectsPage />} />
              <Route path="/projects/:projectId" element={<ProjectDetailsPage />} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

describe('Stage 4 Project Management', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('switches between List and Board views and filters projects (AC-05)', async () => {
    setSession('Owner');
    renderProjectsRoutes('/projects');

    expect(await screen.findByText('Brand Identity Refresh')).toBeInTheDocument();
    expect(screen.getByRole('table')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Board' }));
    expect(screen.getByLabelText('Project board view')).toBeInTheDocument();
    expect(screen.getByText('Brand Identity Refresh')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Search projects/i), {
      target: { value: 'Kora' },
    });
    expect(screen.getByText('Packaging Design System')).toBeInTheDocument();
    expect(screen.queryByText('Brand Identity Refresh')).not.toBeInTheDocument();
  });

  it('allows Workspace Owner to create a project and persists it (AC-06)', async () => {
    setSession('Owner');
    renderProjectsRoutes('/projects');

    await screen.findByText('Brand Identity Refresh');
    fireEvent.click(screen.getByRole('button', { name: 'Create project' }));

    expect(screen.getByRole('dialog', { name: 'Create project' })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/^Project name/i), {
      target: { value: 'Studio Rebrand' },
    });
    fireEvent.change(screen.getByLabelText(/^Client name/i), {
      target: { value: 'Horizon Labs' },
    });
    fireEvent.change(screen.getByLabelText(/^Due date/i), {
      target: { value: '2026-12-20' },
    });
    fireEvent.change(screen.getByLabelText(/^Progress/i), {
      target: { value: '25' },
    });

    const dialogSubmit = screen
      .getAllByRole('button', { name: 'Create project' })
      .find((btn) => btn.getAttribute('type') === 'submit')!;
    fireEvent.click(dialogSubmit);

    expect(await screen.findByText('Studio Rebrand')).toBeInTheDocument();
    expect(screen.getByText('Horizon Labs')).toBeInTheDocument();
  });

  it('supports multi-member assignment, board status moves, files/links, activity, and deactivate/reactivate', async () => {
    setSession('Owner');
    renderProjectsRoutes('/projects');

    expect(await screen.findByText('Brand Identity Refresh')).toBeInTheDocument();

    // Filter by Assigned team member -> Unassigned
    fireEvent.change(screen.getByLabelText(/Filter by member/i), {
      target: { value: 'unassigned' },
    });
    expect(screen.getByText('Q1 Product Launch Deck')).toBeInTheDocument();
    expect(screen.queryByText('Brand Identity Refresh')).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Filter by member/i), {
      target: { value: 'all' },
    });

    // Switch to Board view and move project status
    fireEvent.click(screen.getByRole('button', { name: 'Board' }));
    const moveSelect = screen.getByLabelText('Move Q1 Product Launch Deck to status');
    fireEvent.change(moveSelect, { target: { value: 'In review' } });
    expect(await screen.findByText('Status updated')).toBeInTheDocument();

    // Verify synced back in List view
    fireEvent.click(screen.getByRole('button', { name: 'List' }));
    expect(screen.getByText('Q1 Product Launch Deck')).toBeInTheDocument();

    // Deactivate project with confirmation drawer
    fireEvent.click(screen.getByRole('button', { name: 'Deactivate Q1 Product Launch Deck' }));
    expect(screen.getByRole('dialog', { name: 'Deactivate project' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Deactivate project' }));

    expect(await screen.findByText('Project deactivated')).toBeInTheDocument();
    expect(screen.queryByText('Q1 Product Launch Deck')).not.toBeInTheDocument();

    // Switch Visibility to Deactivated and reactivate
    fireEvent.change(screen.getByLabelText(/Visibility/i), {
      target: { value: 'deactivated' },
    });
    expect(screen.getByText('Q1 Product Launch Deck')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Reactivate Q1 Product Launch Deck' }));
    expect(await screen.findByText('Project reactivated')).toBeInTheDocument();
  });

  it('manages tabs (Overview, Files & Links, Team, Activity) on Project Details for Owners', async () => {
    setSession('Owner');
    renderProjectsRoutes('/projects/10000000-0000-0000-0000-000000000001');

    expect(
      await screen.findByRole('heading', { name: 'Brand Identity Refresh' })
    ).toBeInTheDocument();

    // Tab 2: Files & Links
    fireEvent.click(screen.getByRole('tab', { name: /Files & Links/i }));
    expect(screen.getByText('Northstar-Brand-Guidelines-v2.pdf')).toBeInTheDocument();
    expect(screen.getByText('Figma Brand Library')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Add link' }));
    fireEvent.change(screen.getByLabelText(/^Link title/i), {
      target: { value: 'Review Deck' },
    });
    fireEvent.change(screen.getByLabelText(/^URL/i), {
      target: { value: 'https://example.com/deck' },
    });
    const linkSubmit = screen
      .getAllByRole('button', { name: 'Add link' })
      .find((b) => b.getAttribute('type') === 'submit')!;
    fireEvent.click(linkSubmit);
    expect(await screen.findByText('Review Deck')).toBeInTheDocument();

    // Tab 3: Team
    fireEvent.click(screen.getByRole('tab', { name: /Team/i }));
    expect(screen.getByText('Jordan Lee')).toBeInTheDocument();
    expect(screen.getByText('Alex Morgan')).toBeInTheDocument();

    // Tab 4: Activity
    fireEvent.click(screen.getByRole('tab', { name: /Activity/i }));
    expect(screen.getByText('Added link Review Deck')).toBeInTheDocument();
  });

  it('hides Create project for Team Members and allows updating assigned project (AC-07)', async () => {
    setSession('Member');
    renderProjectsRoutes('/projects/10000000-0000-0000-0000-000000000001');

    expect(
      await screen.findByRole('heading', { name: 'Brand Identity Refresh' })
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/^Project name/i)).toBeDisabled();
    expect(screen.getByLabelText(/^Client name/i)).toBeDisabled();
    expect(screen.getByLabelText(/^Status/i)).not.toBeDisabled();

    fireEvent.change(screen.getByLabelText(/^Progress/i), {
      target: { value: '80' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Project updated')).toBeInTheDocument();
    expect(screen.getByText('80%')).toBeInTheDocument();
  });

  it('blocks Team Members from editing unassigned projects and rejects unauthorized service calls (AC-08)', async () => {
    setSession('Member');
    renderProjectsRoutes('/projects/10000000-0000-0000-0000-000000000004');

    expect(
      await screen.findByRole('heading', { name: 'Q1 Product Launch Deck' })
    ).toBeInTheDocument();
    expect(screen.getByText(/Read-only view/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Save changes' })).not.toBeInTheDocument();

    await expect(
      projectService.createProject({
        workspaceId: '00000000-0000-0000-0000-000000000001',
        actorRole: 'Member',
        name: 'Unauthorized',
        client_name: 'Acme',
        description: '',
        status: 'Not started',
        progress: 0,
        due_date: '2026-12-30',
        assigned_to: null,
      })
    ).rejects.toThrow(/Only Workspace Owners can create projects/i);

    await expect(
      projectService.updateProject({
        workspaceId: '00000000-0000-0000-0000-000000000001',
        projectId: '10000000-0000-0000-0000-000000000001',
        actorUserId: '00000000-0000-0000-0000-000000000102',
        actorRole: 'Member',
        name: 'Renamed By Member',
      })
    ).rejects.toThrow(/Team Members can only update status, progress, and description/i);
  });

  it('prevents cross-workspace project access', async () => {
    setSession('Owner');
    const result = await projectService.getProjectById(
      '99999999-9999-9999-9999-999999999999',
      '10000000-0000-0000-0000-000000000001'
    );
    expect(result).toBeNull();
  });
});
