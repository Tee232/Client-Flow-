import { Layers } from 'lucide-react';
import type { ReactNode } from 'react';
import { Card, ThemeSwitcher } from '../ui';

export interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}

/**
 * Shared centered card layout for Login, Forgot Password, and Password Reset screens.
 */
export function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col justify-between bg-[var(--color-bg)] px-4 py-6 sm:px-6">
      <div className="mx-auto flex w-full max-w-[440px] items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-control)] bg-[var(--color-primary)] text-white"
            aria-hidden="true"
          >
            <Layers className="h-[18px] w-[18px]" />
          </div>
          <span className="font-[var(--font-heading)] text-[18px] font-bold text-[var(--color-text-primary)]">
            ClientFlow
          </span>
        </div>

        <ThemeSwitcher compact />
      </div>

      <main className="mx-auto my-8 w-full max-w-[440px]">
        <Card className="p-6 sm:p-8">
          <div className="mb-6">
            <h1 className="font-[var(--font-heading)] text-[24px] font-bold tracking-tight text-[var(--color-text-primary)]">
              {title}
            </h1>
            <p className="mt-1.5 text-[14px] text-[var(--color-text-secondary)]">
              {subtitle}
            </p>
          </div>

          {children}
        </Card>

        {footer && <div className="mt-4">{footer}</div>}
      </main>

      <footer className="mx-auto w-full max-w-[440px] text-center text-[12px] text-[var(--color-text-muted)]">
        ClientFlow Workspace &bull; Agency Project &amp; Team Management
      </footer>
    </div>
  );
}
