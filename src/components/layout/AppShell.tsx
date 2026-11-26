import { Layers, Menu } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Outlet } from 'react-router-dom';
import { useWorkspace } from '../../hooks/useWorkspace';
import { Sidebar } from './Sidebar';

export interface AppShellProps {
  workspaceName?: string;
  userName?: string;
  userRoleLabel?: string;
  children?: ReactNode;
}

/**
 * Main workspace application shell with responsive sidebar and content spacing.
 */
export function AppShell({
  workspaceName,
  userName,
  userRoleLabel,
  children,
}: AppShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { workspace, user, role } = useWorkspace();

  const resolvedWorkspace = workspaceName ?? workspace?.name ?? 'ClientFlow Studio';
  const resolvedUser = userName ?? user?.full_name ?? 'Workspace User';
  const resolvedRole =
    userRoleLabel ??
    (role === 'Owner' ? 'Workspace Owner' : role === 'Member' ? 'Team Member' : 'Workspace');

  return (
    <div className="flex min-h-screen bg-[var(--color-bg)] text-[var(--color-text-primary)]">
      <Sidebar
        workspaceName={resolvedWorkspace}
        userName={resolvedUser}
        userRoleLabel={resolvedRole}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((prev) => !prev)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Tablet / mobile header bar */}
        <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-surface)] px-4 lg:hidden">
          <div className="flex items-center gap-2.5">
            <div
              className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-control)] bg-[var(--color-primary)] text-white"
              aria-hidden="true"
            >
              <Layers className="h-4 w-4" />
            </div>
            <span className="font-[var(--font-heading)] text-[15px] font-bold text-[var(--color-text-primary)]">
              ClientFlow
            </span>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius-control)] text-[var(--color-text-primary)] hover:bg-[var(--color-surface-secondary)] cursor-pointer"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Desktop 32px / Tablet 24px / Mobile 16px content padding */}
        <main className="mx-auto w-full max-w-[1360px] flex-1 p-4 md:p-6 lg:p-8">
          {children ?? <Outlet />}
        </main>
      </div>
    </div>
  );
}
