import { expect, test } from '@playwright/test';

test('redirects unauthenticated users to login and authenticates Owner flow', async ({ page }) => {
  await page.goto('/dashboard');
  await expect(page.getByRole('heading', { name: 'Sign in to ClientFlow' })).toBeVisible();

  await page.getByLabel(/^Email address/i).fill('owner@clientflow.studio');
  await page.getByLabel(/^Password/i).fill('Password123!');
  await page.getByRole('button', { name: 'Log in' }).click();

  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();

  await page.getByRole('button', { name: 'Dark' }).first().click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});
