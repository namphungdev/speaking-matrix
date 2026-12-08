import { test, expect } from '@playwright/test';

test('profile', async ({ page }) => {
  await page.goto('/app');
  await page.getByRole('button', { name: 'Open user menu' }).click();
  await page.getByRole('menuitem', { name: 'Your Profile' }).click();
  await expect(page.getByText('User Information')).toBeVisible();
});
