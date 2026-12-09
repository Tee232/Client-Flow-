import { Bell, ChevronDown, LogOut, Search, UserCircle } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { DropdownMenu } from '../ui';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

interface TopNavProps {
  onOpenMobileNav?: () => void;
  showMobileMenuButton?: boolean;
}

/**
 * Persistent workspace top navigation with global search, notifications, and profile menu.
 */
export function TopNav({ onOpenMobileNav, showMobileMenuButton = false }: TopNavProps) {
  const { user, role, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchValue, setSearchValue] = useState('');

  const displayName = user?.full_name ?? 'Workspace User';
  const initials = useMemo(() => getInitials(displayName), [displayName]);
  const roleLabel = role === 'Owner' ? 'Workspace Owner' : role === 'Member' ? 'Team Member' : 'Workspace User';

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = searchValue.trim();
    if (!query) return;
    navigate(`/projects?q=${encodeURIComponent(query)}`);
  };

  const profileTrigger = (
    <div className="inline-flex h-10 items-center gap-2.5 rounded-[var(--radius-control)] px-1.5 pr-2 text-left hover:bg-[var(--color-surface-secondary)] transition-colors duration-150">
      <div
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary-subtle)] text-[12px] font-bold text-[var(--color-primary)] ring-1 ring-[var(--color-border)]"
        aria-hidden="true"
      >
        {initials}
      </div>
      <div className="hidden min-w-0 md:block">
        <p className="max-w-[160px] truncate text-[13px] font-semibold leading-4 text-[var(--color-text-primary)]">
          {displayName}
        </p>
        <p className="max-w-[160px] truncate text-[11px] leading-4 text-[var(--color-text-muted)]">
          {roleLabel}
        </p>
      </div>
      <ChevronDown className="h-4 w-4 shrink-0 text-[var(--color-text-muted)]" aria-hidden="true" />
    </div>
  );

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--color-border)] bg-[var(--color-surface)]/95 backdrop-blur supports-[backdrop-filter]:bg-[var(--color-surface)]/90">
      <div className="flex h-16 items-center gap-3 px-4 md:px-6 lg:px-9">
        {showMobileMenuButton && (
          <button
            type="button"
            onClick={onOpenMobileNav}
            aria-label="Open navigation menu"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-control)] border border-[var(--color-border)] text-[var(--color-text-primary)] hover:bg-[var(--color-surface-secondary)] cursor-pointer lg:hidden"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <line x1="4" y1="7" x2="20" y2="7" />
              <line x1="4" y1="12" x2="20" y2="12" />
              <line x1="4" y1="17" x2="20" y2="17" />
            </svg>
          </button>
        )}

        <form onSubmit={handleSearchSubmit} className="min-w-0 flex-1">
          <label className="relative block w-full max-w-[420px]">
            <span className="sr-only">Search workspace</span>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder="Search projects, clients..."
              className="h-10 w-full rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-bg)] py-2 pl-9 pr-3 text-[13px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] transition-colors duration-150 hover:border-[var(--color-border-strong)] focus:border-[var(--color-primary)] focus:outline-none"
            />
          </label>
        </form>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            aria-label="Notifications"
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-control)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] transition-colors duration-150 cursor-pointer"
          >
            <Bell className="h-5 w-5" aria-hidden="true" />
            <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[var(--color-accent)] ring-2 ring-[var(--color-surface)]" aria-hidden="true" />
          </button>

          <div className="hidden h-6 w-px bg-[var(--color-border)] sm:block" aria-hidden="true" />

          <DropdownMenu
            trigger={profileTrigger}
            triggerLabel="Open profile menu"
            align="right"
            items={[
              {
                id: 'view-profile',
                label: 'View Profile',
                icon: <UserCircle className="h-4 w-4" />,
                selected: location.pathname === '/account',
                onSelect: () => navigate('/account'),
              },
              {
                id: 'logout',
                label: 'Logout',
                icon: <LogOut className="h-4 w-4" />,
                destructive: true,
                onSelect: () => {
                  void logout();
                },
              },
            ]}
          />
        </div>
      </div>
    </header>
  );
}
