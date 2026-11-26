import loginStudioImage from '../../../Images/Login Image.jpg';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ThemeSwitcher } from '../ui';
import { BrandLogo } from './BrandLogo';

export interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}

/**
 * Split-screen authentication shell used across Login, Forgot Password, Password Reset,
 * and Invitation Acceptance screens. Prioritizes the form above the fold on mobile/tablet.
 */
export function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  return (
    <div className="flex min-h-screen w-full flex-col bg-[var(--color-bg)] lg:grid lg:grid-cols-[minmax(0,48%)_minmax(0,52%)]">
      {/* Left panel: Brand header, authentication form, and local helper/footer */}
      <div className="order-1 flex flex-1 flex-col justify-between border-b border-[var(--color-border)] bg-[var(--color-surface)] px-5 py-6 sm:px-10 sm:py-8 lg:border-r lg:border-b-0 lg:px-12 xl:px-16">
        <header className="mx-auto flex w-full max-w-[410px] items-center justify-between gap-4">
          <Link
            to="/login"
            aria-label="ClientFlow home"
            className="inline-flex min-h-[44px] items-center rounded-[var(--radius-xs)] focus-visible:outline-2 focus-visible:outline-[var(--color-primary)]"
          >
            <BrandLogo variant="full" className="h-10 sm:h-11" />
          </Link>

          <ThemeSwitcher compact />
        </header>

        <main className="mx-auto my-8 w-full max-w-[410px]">
          <div className="mb-7">
            <h1 className="font-[var(--font-heading)] text-[26px] sm:text-[28px] font-bold leading-[1.2] tracking-tight text-[var(--color-text-primary)]">
              {title}
            </h1>
            <p className="mt-2 text-[15px] leading-[1.5] text-[var(--color-text-secondary)]">
              {subtitle}
            </p>
          </div>

          {children}

          {footer && <div className="mt-6">{footer}</div>}
        </main>

        <footer className="mx-auto w-full max-w-[410px] pt-2 text-[12px] text-[var(--color-text-muted)]">
          ClientFlow Workspace &bull; Agency Project &amp; Team Management
        </footer>
      </div>

      {/* Right panel: Studio photography with bottom dark gradient and glass editorial overlay */}
      <aside
        aria-label="ClientFlow workspace showcase"
        className="order-2 bg-[var(--color-bg)] p-4 pt-5 sm:px-10 sm:pb-8 lg:sticky lg:top-0 lg:h-screen lg:p-5"
      >
        <div className="relative h-[320px] w-full overflow-hidden rounded-[var(--radius-modal)] border border-[var(--color-border)] shadow-[var(--shadow-md)] sm:h-[360px] lg:h-full">
          <img
            src={loginStudioImage}
            alt="Creative agency team collaborating around meeting table in a studio"
            className="h-full w-full object-cover object-[center_15%] lg:object-center"
          />

          {/* Subtle dark gradient at the bottom for legible glass overlay */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[72%] bg-gradient-to-t from-[#0D111A]/85 via-[#0D111A]/35 to-transparent"
          />

          {/* Lightly blurred glass-style text container */}
          <div className="absolute inset-x-3 bottom-3 rounded-[var(--radius-modal)] border border-white/15 bg-[#111520]/48 p-3.5 shadow-[var(--shadow-lg)] backdrop-blur-md sm:inset-x-6 sm:bottom-6 sm:p-6">
            <div className="mb-1.5 flex items-center gap-2 sm:mb-3">
              <BrandLogo variant="symbol" className="h-5 w-5 rounded-[5px] sm:h-6 sm:w-6 sm:rounded-[6px]" alt="" />
              <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-white/85 sm:text-[11px]">
                Agency Workspace
              </span>
            </div>

            <h2 className="font-[var(--font-heading)] text-[16px] font-bold leading-[1.25] tracking-tight text-white sm:text-[22px] xl:text-[24px]">
              Less chasing updates. More creating great work.
            </h2>

            <p className="mt-1 text-[12px] leading-[1.45] text-white/85 sm:mt-2 sm:text-[14px] xl:text-[15px]">
              Keep your clients, projects and team aligned in one workspace, so your agency can focus
              on doing its best work.
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
