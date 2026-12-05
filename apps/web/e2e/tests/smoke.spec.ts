import { test, expect } from '@playwright/test';

test('smoke', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Get started' }).click();
  await page.waitForURL('/app');

  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
});
