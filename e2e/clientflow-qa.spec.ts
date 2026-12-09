import { expect, test, type Page } from '@playwright/test';

const VIEWPORTS = [
  { name: 'desktop', width: 1280, height: 800 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'mobile', width: 390, height: 844 },
] as const;

async function loginAs(page: Page, email: string, password = 'Password123!') {
  await page.goto('/login');
  await page.getByLabel(/^Work email/i).fill(email);
  await page.getByLabel(/^Password/i).fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
}

async function assertNoHorizontalOverflow(page: Page, contextLabel: string) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(
    scrollWidth,
    `Horizontal overflow detected at ${contextLabel}: scrollWidth=${scrollWidth}, clientWidth=${clientWidth}`
  ).toBeLessThanOrEqual(clientWidth);
}

test.describe('Stage 8 Functional, Permission, Responsive & Theme QA', () => {
  test('enforces auth validation, login error, password recovery, and logout (AC-01, AC-02, AC-03, AC-03b, AC-21, AC-22)', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error' && !msg.text().includes('net::ERR_')) {
        consoleErrors.push(msg.text());
      }
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));

    // AC-03: Unauthenticated redirect & Split-screen visual elements
    await page.goto('/dashboard');
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    await expect(page.getByText('Sign in to your ClientFlow workspace')).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Less chasing updates. More creating great work.' })
    ).toBeVisible();
    await expect(
      page.getByText(
        'Keep your clients, projects and team aligned in one workspace, so your agency can focus on doing its best work.'
      )
    ).toBeVisible();
    await expect(page.getByRole('img', { name: 'ClientFlow' })).toBeVisible();

    // Show/hide password toggle
    const passwordField = page.getByLabel(/^Password/i);
    await expect(passwordField).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: 'Show password' }).click();
    await expect(passwordField).toHaveAttribute('type', 'text');
    await page.getByRole('button', { name: 'Hide password' }).click();
    await expect(passwordField).toHaveAttribute('type', 'password');

    // Empty form validation
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByText('Work email is required.')).toBeVisible();
    await expect(page.getByText('Password is required.')).toBeVisible();

    // AC-02: Invalid credentials
    await page.getByLabel(/^Work email/i).fill('owner@clientflow.studio');
    await page.getByLabel(/^Password/i).fill('WrongPass123!');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByRole('alert')).toContainText('Invalid email or password.');

    // AC-03b: Forgot password & reset password simulated flow
    await page.getByRole('link', { name: 'Forgot password?' }).click();
    await expect(page.getByRole('heading', { name: 'Forgot password' })).toBeVisible();

    // Format validation first
    await page.getByLabel(/^Work email/i).fill('not-an-email');
    await page.getByRole('button', { name: 'Send reset link' }).click();
    await expect(page.getByText('Enter a valid email address.')).toBeVisible();

    // tolu@gmail.com — should fail
    await page.getByLabel(/^Work email/i).fill('tolu@gmail.com');
    await page.getByRole('button', { name: 'Send reset link' }).click();
    await expect(
      page.getByText('Please use your ClientFlow work email (e.g. name@clientflow.com).')
    ).toBeVisible();

    // tolu@yahoo.com — should fail
    await page.getByLabel(/^Work email/i).fill('tolu@yahoo.com');
    await page.getByRole('button', { name: 'Send reset link' }).click();
    await expect(
      page.getByText('Please use your ClientFlow work email (e.g. name@clientflow.com).')
    ).toBeVisible();

    // tolu@clientflow.com — should pass
    await page.getByLabel(/^Work email/i).fill('tolu@clientflow.com');
    await page.getByRole('button', { name: 'Send reset link' }).click();
    await expect(page.getByText('Recovery instructions sent')).toBeVisible();

    await page.getByRole('link', { name: /Continue to Reset Password/i }).click();
    await expect(page.getByRole('heading', { name: 'Reset password' })).toBeVisible();
    await page.getByLabel(/^New password/i).fill('Password123!');
    await page.getByLabel(/^Confirm new password/i).fill('Password123!');
    await page.getByRole('button', { name: 'Update password' }).click();
    await expect(page.getByText('Password updated')).toBeVisible();

    // AC-01, AC-21, AC-22: Login & Logout
    await loginAs(page, 'owner@clientflow.studio');
    await page.getByRole('link', { name: 'Account' }).first().click();
    await expect(page.getByRole('heading', { name: 'Account' })).toBeVisible();
    await expect(page.getByText('owner@clientflow.studio')).toBeVisible();

    await page.getByRole('button', { name: 'Log out' }).click();
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('validates Owner project lifecycle across Dashboard, List/Board views, and Project Details (AC-04, AC-05, AC-06)', async ({
    page,
  }) => {
    await loginAs(page, 'owner@clientflow.studio');

    await expect(page.getByText(/Welcome back, Alex/i)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Create project' })).toBeVisible();

    // Create project from Projects page
    await page.getByRole('link', { name: 'Projects' }).first().click();
    await expect(page.getByRole('heading', { name: 'Projects' })).toBeVisible();

    await page.getByRole('button', { name: 'Create project' }).click();
    await expect(page.getByRole('dialog', { name: 'Create project' })).toBeVisible();

    await page.getByLabel(/^Project name/i).fill('Playwright Brand Audit');
    await page.getByLabel(/^Client name/i).fill('Vanguard Co');
    await page.getByLabel(/^Progress/i).fill('40');
    await page.getByLabel(/^Due date/i).fill('2026-12-28');
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Create project' })
      .click();

    await expect(page.getByRole('link', { name: 'Playwright Brand Audit' })).toBeVisible();

    // Board view consistency & column status move
    await page.getByRole('button', { name: 'Board' }).click();
    await expect(page.getByLabel('Project board view')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Playwright Brand Audit' })).toBeVisible();
    await page
      .getByLabel('Move Playwright Brand Audit to status')
      .selectOption('In progress');
    await expect(page.getByText('Status updated')).toBeVisible();

    // Project details persistence & tabs
    await page.getByRole('link', { name: 'Playwright Brand Audit' }).click();
    await expect(
      page.getByRole('heading', { name: 'Playwright Brand Audit' })
    ).toBeVisible();

    await page.getByLabel(/^Progress/i).fill('75');
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByText('Project updated')).toBeVisible();

    await page.reload();
    await expect(page.getByText('75% complete')).toBeVisible();

    // Verify Files & Links, Team, and Activity tabs
    await page.getByRole('tab', { name: /Files & Links/i }).click();
    await page.getByRole('button', { name: 'Add link' }).click();
    await page.getByLabel(/^Link title/i).fill('QA Staging Link');
    await page.getByLabel(/^URL/i).fill('https://example.com/staging');
    await page.getByRole('dialog').getByRole('button', { name: 'Add link' }).click();
    await expect(page.getByRole('link', { name: 'QA Staging Link' })).toBeVisible();

    await page.getByRole('tab', { name: /Activity/i }).click();
    await expect(page.getByText('Added link QA Staging Link')).toBeVisible();
  });

  test('validates Team Member restrictions and Owner invitation lifecycle (AC-07 to AC-16)', async ({
    page,
  }) => {
    // 1. Owner creates and revokes / accepts simulated invitations
    await loginAs(page, 'owner@clientflow.studio');
    await page.getByRole('link', { name: 'Team' }).first().click();
    await expect(page.getByRole('button', { name: 'Invite member' })).toBeVisible();

    await page.getByRole('button', { name: 'Invite member' }).click();
    const inviteDialog = page.getByRole('dialog');
    await expect(inviteDialog.getByRole('heading', { name: 'Invite team member' })).toBeVisible();

    await inviteDialog.getByLabel(/Work email address/i).fill('revoke.test@agency.com');
    await inviteDialog.getByRole('button', { name: 'Send invitation' }).click();
    await expect(inviteDialog.getByText(/Invitation sent to revoke\.test@agency\.com/i)).toBeVisible();

    await inviteDialog.getByRole('button', { name: 'Invite another member' }).click();
    await inviteDialog.getByLabel(/Work email address/i).fill('accept.test@agency.com');
    await inviteDialog.getByRole('button', { name: 'Send invitation' }).click();
    await expect(inviteDialog.getByText(/Invitation sent to accept\.test@agency\.com/i)).toBeVisible();

    const acceptHref = (await inviteDialog.locator('code').textContent())?.trim();
    expect(acceptHref).toBeTruthy();

    await inviteDialog.getByRole('button', { name: 'Done' }).click();

    // Revoke first invitation on /team via confirmation drawer
    const revokeRow = page.getByRole('row', { name: /revoke\.test@agency\.com/i });
    await expect(revokeRow).toBeVisible();
    await revokeRow.getByRole('button', { name: 'Revoke' }).click();
    const revokeDialog = page.getByRole('dialog');
    await revokeDialog.getByRole('button', { name: 'Revoke invitation' }).click();
    await expect(revokeRow.getByText('Revoked', { exact: true })).toBeVisible();

    // Accept second invitation via /invitations/accept
    await page.goto(acceptHref!);
    await expect(page.getByText('accept.test@agency.com', { exact: true })).toBeVisible();
    await page.getByLabel(/^Full name/i).fill('Casey Brooks');
    await page.getByLabel(/^Create password/i).fill('Password123!');
    await page.getByRole('button', { name: 'Accept invitation' }).click();
    await expect(page.getByText('Invitation accepted')).toBeVisible();

    // Newly accepted Team Member can log in and is subject to Member restrictions
    await page.evaluate(() => {
      localStorage.removeItem('clientflow-preview-auth');
      sessionStorage.removeItem('clientflow-preview-auth');
    });
    await loginAs(page, 'accept.test@agency.com', 'Password123!');
    await expect(page.getByText(/Welcome back, Casey/i)).toBeVisible();

    // Switch to seeded Team Member account and verify restrictions
    await page.evaluate(() => {
      localStorage.removeItem('clientflow-preview-auth');
      sessionStorage.removeItem('clientflow-preview-auth');
    });
    await loginAs(page, 'member@clientflow.studio');

    // Dashboard hides Create project
    await expect(page.getByRole('button', { name: 'Create project' })).toHaveCount(0);

    // Projects: assigned project editable, unassigned read-only
    await page.getByRole('link', { name: 'Projects' }).first().click();
    await expect(page.getByRole('heading', { name: 'Projects' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Create project' })).toHaveCount(0);

    await page.getByRole('table').getByRole('link', { name: 'Brand Identity Refresh' }).click();
    await expect(page.getByLabel(/^Project name/i)).toBeDisabled();
    await expect(page.getByLabel(/^Status/i)).toBeEnabled();

    await page.getByRole('link', { name: /Back to projects/i }).click();
    await page.getByRole('link', { name: 'Q1 Product Launch Deck' }).click();
    await expect(page.getByText(/Read-only view/i)).toBeVisible();

    // Team page hides Invite member & Invitations list
    await page.getByRole('link', { name: 'Team' }).first().click();
    await expect(page.getByText('Casey Brooks')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Invite member' })).toHaveCount(0);
    await expect(page.getByText(/Invitations \(/i)).toHaveCount(0);

    // AC-16: Direct URL access to /team/invitations/new is denied
    await page.goto('/team/invitations/new');
    await expect(page.getByRole('heading', { name: 'Team' })).toBeVisible();
    await expect(page.getByRole('alert')).toContainText('Access denied');
  });

  for (const vp of VIEWPORTS) {
    test(`checks responsive layout and Light/Dark themes at ${vp.name} (${vp.width}x${vp.height})`, async ({
      page,
    }) => {
      test.setTimeout(60_000);
      const consoleErrors: string[] = [];
      const pageErrors: string[] = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error' && !msg.text().includes('net::ERR_')) {
          consoleErrors.push(msg.text());
        }
      });
      page.on('pageerror', (err) => pageErrors.push(err.message));

      await page.setViewportSize({ width: vp.width, height: vp.height });

      // Light mode login check + split-screen / mobile priority verification
      await page.goto('/login');
      await page.evaluate(() => localStorage.setItem('clientflow-theme', 'light'));
      await page.reload();
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
      await assertNoHorizontalOverflow(page, `${vp.name}-light-login`);

      const formBox = await page.getByRole('button', { name: 'Sign in' }).boundingBox();
      const showcaseBox = await page
        .getByRole('complementary', { name: 'ClientFlow workspace showcase' })
        .boundingBox();
      expect(formBox).not.toBeNull();
      expect(showcaseBox).not.toBeNull();
      if (vp.width >= 1024) {
        expect(showcaseBox!.x).toBeGreaterThan(formBox!.x);
      } else {
        expect(formBox!.y).toBeLessThan(showcaseBox!.y);
      }

      // Dark mode login check
      await page.getByRole('button', { name: 'Dark' }).first().click();
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
      await assertNoHorizontalOverflow(page, `${vp.name}-dark-login`);
      await page.getByRole('button', { name: /Switch to System/i }).click();
      await page.getByRole('button', { name: /Switch to Light/i }).click();
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

      await loginAs(page, 'owner@clientflow.studio');

      const routes = [
        '/dashboard',
        '/projects',
        '/projects/10000000-0000-0000-0000-000000000001',
        '/team',
        '/team/invitations/new',
        '/account',
      ];

      // Check Light theme across all routes
      for (const route of routes) {
        await page.goto(route);
        await assertNoHorizontalOverflow(page, `${vp.name}-light-${route}`);
      }

      // Switch to Dark theme on /account and verify persistence + overflow across key screens
      await page.getByRole('button', { name: 'Dark' }).first().click();
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
      await page.reload();
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

      for (const route of ['/dashboard', '/projects', '/team', '/team/invitations/new']) {
        await page.goto(route);
        await assertNoHorizontalOverflow(page, `${vp.name}-dark-${route}`);
      }

      // Check Board view & Modal fit on mobile/tablet/desktop
      await page.goto('/projects');
      await page.getByRole('button', { name: 'Board' }).click();
      await assertNoHorizontalOverflow(page, `${vp.name}-dark-projects-board`);

      await page.getByRole('button', { name: 'Create project' }).click();
      const dialog = page.getByRole('dialog', { name: 'Create project' });
      await expect(dialog).toBeVisible();
      const box = await dialog.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.width).toBeLessThanOrEqual(vp.width);
      await page.getByRole('button', { name: 'Close modal' }).click();

      // Verify mobile/tablet drawer navigation works cleanly
      if (vp.width < 1024) {
        await page.getByRole('button', { name: 'Open navigation menu' }).click();
        await expect(
          page.getByRole('complementary', { name: 'Mobile navigation' })
        ).toBeVisible();
        await page.getByRole('button', { name: 'Close navigation menu' }).click();
      }

      expect(consoleErrors).toEqual([]);
      expect(pageErrors).toEqual([]);
    });
  }
});
