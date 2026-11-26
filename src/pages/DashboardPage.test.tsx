import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ToastProvider } from '../components/ui';
import { AuthProvider } from '../hooks/useAuth';
import { ThemeProvider } from '../hooks/useTheme';
import * as projectService from '../services/projectService';
import type { Project } from '../types';
import { DashboardPage } from './DashboardPage';

const SAMPLE_PROJECTS: Project[] = [
  {
    id: 'p1',
    workspace_id: '00000000-0000-0000-0000-000000000001',
    name: 'Brand Refresh',
    client_name: 'Northstar Goods',
    description: 'Guidelines and logo update.',
    status: 'In progress',
    progress: 50,
    start_date: '2026-11-01',
    due_date: '2026-12-01',
    assigned_to: 'u2',
    assignee_name: 'Jordan Lee',
    assigned_members: [
      {
        user_id: 'u2',
        full_name: 'Jordan Lee',
        email: 'member@clientflow.studio',
        role: 'Member',
        assigned_at: '2026-11-01T00:00:00.000Z',
      },
    ],
    files: [],
    links: [],
    activity: [],
    is_active: true,
    created_at: '2026-11-01T00:00:00.000Z',
    updated_at: '2026-11-25T10:00:00.000Z',
  },
  {
    id: 'p2',
    workspace_id: '00000000-0000-0000-0000-000000000001',
    name: 'Packaging System',
    client_name: 'Kora Botanicals',
    description: 'Packaging dielines.',
    status: 'Completed',
    progress: 100,
    start_date: '2026-10-15',
    due_date: '2026-11-20',
    assigned_to: 'u1',
    assignee_name: 'Alex Morgan',
    assigned_members: [
      {
        user_id: 'u1',
        full_name: 'Alex Morgan',
        email: 'owner@clientflow.studio',
        role: 'Owner',
        assigned_at: '2026-10-15T00:00:00.000Z',
      },
    ],
    files: [],
    links: [],
    activity: [],
    is_active: true,
    created_at: '2026-10-15T00:00:00.000Z',
    updated_at: '2026-11-20T10:00:00.000Z',
  },
];

function setStoredSession(role: 'Owner' | 'Member') {
  localStorage.setItem(
    'clientflow-preview-auth',
    JSON.stringify({
      user: {
        id: role === 'Owner' ? 'u1' : 'u2',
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

function renderDashboard() {
  return render(
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter>
            <DashboardPage />
          </MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

describe('Stage 3 Dashboard', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('computes summary metrics and deadline sorting accurately', () => {
    const refDate = new Date('2026-11-26T12:00:00Z');
    const summary = projectService.computeDashboardSummary(SAMPLE_PROJECTS, refDate);

    expect(summary.totalProjects).toBe(2);
    expect(summary.activeProjects).toBe(1);
    expect(summary.completedProjects).toBe(1);
    expect(summary.upcomingDeadlinesCount).toBe(1);
    expect(summary.inProgressCount).toBe(1);
    expect(summary.overdueCount).toBe(0);
    expect(summary.averageCompletion).toBe(75);
    expect(summary.upcomingDeadlines[0]?.name).toBe('Brand Refresh');
  });

  it('renders live workspace data, Owner oversight panel, and Create project CTA (AC-04)', async () => {
    setStoredSession('Owner');
    vi.spyOn(projectService, 'listWorkspaceProjects').mockResolvedValue(SAMPLE_PROJECTS);

    renderDashboard();

    expect(await screen.findByText('Packaging System')).toBeInTheDocument();
    expect(screen.getAllByText(/ClientFlow Studio/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Welcome back, Alex/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create project' })).toBeInTheDocument();
    expect(await screen.findByText('Team overview')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Invite member' })).toBeInTheDocument();
    expect(screen.getAllByText('Brand Refresh').length).toBeGreaterThanOrEqual(1);

    // Owner can open Create project modal directly from Dashboard
    fireEvent.click(screen.getByRole('button', { name: 'Create project' }));
    expect(screen.getByRole('dialog', { name: 'Create project' })).toBeInTheDocument();
  });

  it('hides Owner-only Create project and Team overview actions for Team Members', async () => {
    setStoredSession('Member');
    vi.spyOn(projectService, 'listWorkspaceProjects').mockResolvedValue(SAMPLE_PROJECTS);

    renderDashboard();

    expect(await screen.findByText('Packaging System')).toBeInTheDocument();
    expect(screen.getByText(/Welcome back, Jordan/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Create project' })).not.toBeInTheDocument();
    expect(screen.queryByText('Team overview')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Invite member' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'View projects' })).toBeInTheDocument();
  });

  it('renders empty states when workspace has no projects', async () => {
    setStoredSession('Member');
    vi.spyOn(projectService, 'listWorkspaceProjects').mockResolvedValue([]);

    renderDashboard();

    expect(await screen.findByText('No workspace projects yet')).toBeInTheDocument();
    expect(screen.getByText('No upcoming deadlines')).toBeInTheDocument();
  });

  it('renders error alert and supports retry on load failure', async () => {
    setStoredSession('Owner');
    const spy = vi
      .spyOn(projectService, 'listWorkspaceProjects')
      .mockRejectedValueOnce(new Error('Network timeout'))
      .mockResolvedValueOnce(SAMPLE_PROJECTS);

    renderDashboard();

    expect(await screen.findByRole('alert')).toHaveTextContent('Network timeout');
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByText('Packaging System')).toBeInTheDocument();
    expect(spy).toHaveBeenCalledTimes(2);
  });
});
