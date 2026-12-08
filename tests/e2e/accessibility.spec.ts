import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function expectNoCriticalAxe(page: import('@playwright/test').Page, label: string) {
  const results = await new AxeBuilder({ page }).analyze();
  const critical = results.violations.filter((v) => v.impact === 'critical');
  expect(critical, `${label}: ${JSON.stringify(critical, null, 2)}`).toEqual([]);
}

test('axe: home page has no critical violations', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Go from Scratch to Pro' })).toBeVisible();
  await expectNoCriticalAxe(page, 'home');
});

test('axe: lesson page has no critical violations', async ({ page }) => {
  await page.goto('/lessons/level-1-foundations/arrays-slices-and-maps');
  await expect(page.getByRole('heading', { name: 'Arrays, slices and maps' })).toBeVisible();
  await expectNoCriticalAxe(page, 'lesson');
});

test('axe: dashboard heatmap has no critical violations', async ({ page }) => {
  await page.goto('/auth/signin');
  await page.getByLabel(/Demo user id/).fill('e2e-axe');
  await page.getByRole('button', { name: /Sign in with GitHub/ }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  // TzSync sets the tz cookie and reloads once on first visit; let it settle.
  await page.waitForLoadState('networkidle');
  await expect(page.getByTestId('heatmap')).toBeVisible();
  await expectNoCriticalAxe(page, 'dashboard');
});
