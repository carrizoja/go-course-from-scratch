import { test, expect } from '@playwright/test';

test('smoke: home page loads and lists the course', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/Go from Scratch to Pro/);
  await expect(page.getByRole('link', { name: 'Hello Go and the toolchain' })).toBeVisible();
});
