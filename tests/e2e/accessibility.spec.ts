import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signIn } from './helpers/auth.js';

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
  await signIn(page, 'e2e-axe', { waitForNetworkIdle: true });
  await expect(page.getByTestId('heatmap')).toBeVisible();
  await expectNoCriticalAxe(page, 'dashboard');
});
