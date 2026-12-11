import {
  Bell,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  FolderKanban,
  LayoutDashboard,
  Palette,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { cn } from '../../lib/cn';
import { useWorkspace } from '../../hooks/useWorkspace';
import { BrandLogo } from '../auth/BrandLogo';
import { ThemeSwitcher } from '../ui/ThemeSwitcher';

export interface SidebarProps {
  workspaceName?: string;
  userName?: string;
  userRoleLabel?: string;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const PRIMARY_NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/projects', label: 'Projects', icon: FolderKanban },
  { to: '/team', label: 'Team', icon: Users },
  { to: '/account', label: 'Account', icon: UserCircle },
];

const FOUNDATION_NAV = [
  { to: '/design-system', label: 'Design System', icon: Palette },
];

const MEMBER_PROJECTS_NAV = [
  { to: '/projects', label: 'My Projects', icon: FolderKanban },
];

const MEMBER_DELIVERABLES_NAV = [
  { to: '/my-deliverables', label: 'My Deliverables', icon: ClipboardCheck },
];

const MEMBER_DISABLED_NAV = [
  { label: 'Notifications', icon: Bell },
];

function getUserInitials(name: string): string {
  const parts = name.split(' ').filter(Boolean);
  if (parts.length === 0) return 'CF';
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

/**
 * Shared workspace sidebar navigation (240px expanded, 72px collapsed, mobile drawer).
 */
export function Sidebar({
  workspaceName = 'ClientFlow Studio',
  userName = 'Workspace User',
  userRoleLabel = 'Stage 1 Shell',
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const { role } = useWorkspace();
  const isMember = role === 'Member';

  const renderNavLinks = (items: typeof PRIMARY_NAV, isCollapsed: boolean) => (
    <ul className="flex flex-col gap-1">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <li key={item.to}>
            <NavLink
              to={item.to}
              onClick={onCloseMobile}
              title={isCollapsed ? item.label : undefined}
              aria-label={isCollapsed ? item.label : undefined}
              className={({ isActive }) =>
                cn(
                  'flex h-10 items-center gap-3 rounded-[var(--radius-control)] px-3 text-[14px] font-semibold transition-colors duration-150',
                  isCollapsed && 'justify-center px-0',
                  isActive
                    ? 'bg-[var(--color-primary-subtle)] text-[var(--color-primary)]'
                    : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]'
                )
              }
            >
              <Icon className="h-[19px] w-[19px] shrink-0" aria-hidden="true" />
              {!isCollapsed && <span className="truncate">{item.label}</span>}
            </NavLink>
          </li>
        );
      })}
    </ul>
  );

  const sidebarContent = (isMobile: boolean) => {
    const isCollapsed = !isMobile && collapsed;

    return (
      <div className="flex h-full flex-col justify-between bg-[var(--color-surface)]">
        <div>
          {/* Workspace identity */}
          <div
            className={cn(
              'flex h-16 items-center justify-between border-b border-[var(--color-border)] px-4',
              isCollapsed && 'justify-center px-2'
            )}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <BrandLogo variant="symbol" className="h-9 w-9 rounded-[var(--radius-control)]" alt="" />
              {!isCollapsed && (
                <div className="min-w-0">
                  <p className="truncate font-[var(--font-heading)] text-[15px] font-bold text-[var(--color-text-primary)]">
                    ClientFlow
                  </p>
                  <p className="truncate text-[12px] text-[var(--color-text-muted)]">
                    {workspaceName}
                  </p>
                </div>
              )}
            </div>

            {isMobile ? (
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close navigation menu"
                className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-control)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            ) : (
              !isCollapsed && (
                <button
                  type="button"
                  onClick={onToggleCollapse}
                  aria-label="Collapse sidebar"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-xs)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
              )
            )}
          </div>

          {!isMobile && isCollapsed && (
            <div className="flex justify-center pt-3">
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label="Expand sidebar"
                className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-xs)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Navigation groups */}
          <nav aria-label="Primary navigation" className="px-3 py-4">
            {!isCollapsed && (
              <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                Workspace
              </p>
            )}
            {isMember ? (
              <>
                {renderNavLinks([PRIMARY_NAV[0]], isCollapsed)}
                {renderNavLinks(MEMBER_PROJECTS_NAV, isCollapsed)}
                {renderNavLinks(MEMBER_DELIVERABLES_NAV, isCollapsed)}
                <ul className="mt-1 flex flex-col gap-1">
                  {MEMBER_DISABLED_NAV.map((item) => {
                    const Icon = item.icon;
                    return (
                      <li key={item.label}>
                        <button
                          type="button"
                          disabled
                          title={isCollapsed ? item.label : undefined}
                          aria-label={isCollapsed ? item.label : undefined}
                          className={cn(
                            'flex h-10 w-full items-center gap-3 rounded-[var(--radius-control)] px-3 text-[14px] font-semibold',
                            'cursor-not-allowed text-[var(--color-text-muted)] opacity-60',
                            isCollapsed && 'justify-center px-0'
                          )}
                        >
                          <Icon className="h-[19px] w-[19px] shrink-0" aria-hidden="true" />
                          {!isCollapsed && <span className="truncate">{item.label}</span>}
                        </button>
                      </li>
                    );
                  })}
                </ul>
                {renderNavLinks(
                  [{ to: '/account', label: 'Profile / Account Settings', icon: UserCircle }],
                  isCollapsed
                )}
              </>
            ) : (
              <>
                {renderNavLinks(PRIMARY_NAV, isCollapsed)}

                <div className="my-4 border-t border-[var(--color-border)]" />

                {!isCollapsed && (
                  <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                    Foundation
                  </p>
                )}
                {renderNavLinks(FOUNDATION_NAV, isCollapsed)}
              </>
            )}
          </nav>
        </div>

        {/* Account & theme footer */}
        <div className="border-t border-[var(--color-border)] p-3">
          <div className={cn('mb-3 flex', isCollapsed && 'justify-center')}>
            <ThemeSwitcher compact={isCollapsed} />
          </div>

          <div
            className={cn(
              'flex items-center gap-2.5 rounded-[var(--radius-control)] bg-[var(--color-surface-secondary)] p-2',
              isCollapsed && 'justify-center p-1.5'
            )}
          >
            <div
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary-subtle)] text-[12px] font-bold text-[var(--color-primary)]"
              aria-hidden="true"
            >
              {getUserInitials(userName)}
            </div>
            {!isCollapsed && (
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold text-[var(--color-text-primary)]">
                  {userName}
                </p>
                <p className="truncate text-[11px] text-[var(--color-text-muted)]">
                  {userRoleLabel}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside
        aria-label="Sidebar"
        className={cn(
          'hidden lg:block shrink-0 border-r border-[var(--color-border)] bg-[var(--color-surface)] transition-[width] duration-200',
          collapsed ? 'w-[72px]' : 'w-[240px]'
        )}
      >
        <div className="sticky top-0 h-screen">{sidebarContent(false)}</div>
      </aside>

      {/* Mobile / Tablet drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="presentation">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside
            aria-label="Mobile navigation"
            className="relative z-10 h-full w-[260px] border-r border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-lg)]"
          >
            {sidebarContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
