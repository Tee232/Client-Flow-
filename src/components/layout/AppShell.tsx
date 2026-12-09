import { useState, type ReactNode } from 'react';
import { Outlet } from 'react-router-dom';
import { useWorkspace } from '../../hooks/useWorkspace';
import { Sidebar } from './Sidebar';
import { TopNav } from './TopNav';

export interface AppShellProps {
  workspaceName?: string;
  userName?: string;
  userRoleLabel?: string;
  children?: ReactNode;
}

/**
 * Main workspace application shell with persistent top navigation and responsive sidebar.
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
        <TopNav
          showMobileMenuButton
          onOpenMobileNav={() => setMobileOpen(true)}
        />

        {/* Desktop 36px horizontal / 32px vertical, Tablet 24px, Mobile 16px content padding */}
        <main className="w-full flex-1 p-4 md:p-6 lg:px-9 lg:py-8">
          {children ?? <Outlet />}
        </main>
      </div>
    </div>
  );
}
