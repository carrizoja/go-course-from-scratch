import { test, expect, type Page } from '@playwright/test';

/**
 * Live e2e against the real Go Playground (through /api/run).
 * These supplement the stubbed tests in course.spec.ts.
 */
test.describe.configure({ timeout: 120_000 });

async function signIn(page: Page, userId: string) {
  await page.goto('/auth/signin');
  await page.getByLabel(/Demo user id/).fill(userId);
  await page.getByRole('button', { name: /Sign in with GitHub/ }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  // TzSync reloads the dashboard once to persist the tz cookie; let it settle.
  await page.waitForLoadState('networkidle');
}

async function gotoLesson(page: Page, url: string) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      await page.goto(url);
    } catch {
      continue; // dev-server first-compile aborts are transient
    }
    if (page.url().endsWith(url)) return;
  }
  await page.goto(url);
}

async function replaceCode(page: Page, code: string) {
  await page.locator('section[data-block="x1"]').scrollIntoViewIfNeeded();
  const editor = page.locator('.cm-content');
  await expect(editor).toBeVisible();
  await editor.click();
  await page.keyboard.press('Control+a');
  await page.keyboard.type(code, { delay: 0 });
}

test('live Run prints program output through the Playground', async ({ page }) => {
  await signIn(page, 'live-run');
  await gotoLesson(page, '/lessons/level-1-foundations/hello-go');
  await page.locator('section[data-block="x1"]').scrollIntoViewIfNeeded();
  await expect(page.locator('.cm-content')).toContainText('Hello, Go!');
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(page.getByTestId('run-output')).toContainText('Hello, Go!', { timeout: 30_000 });
});

test('live Run shows compiler errors', async ({ page }) => {
  await signIn(page, 'live-compile');
  await gotoLesson(page, '/lessons/level-1-foundations/hello-go');
  await replaceCode(
    page,
    'package main\nimport "fmt"\nfunc main() {\n\tx := 1\n\tfmt.Println("hi")\n}\n',
  );
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(page.getByTestId('compiler-errors')).toContainText('declared and not used: x', { timeout: 30_000 });
});

test('live Check passes with the solution and fails with the starter', async ({ page }) => {
  await signIn(page, 'live-check');
  await gotoLesson(page, '/lessons/level-1-foundations/arrays-slices-and-maps');
  await page.locator('section[data-block="x1"]').scrollIntoViewIfNeeded();
  // Starter (returns 0) must fail.
  await page.getByRole('button', { name: 'Check', exact: true }).click();
  await expect(page.getByText('FAIL')).toBeVisible({ timeout: 30_000 });

  await replaceCode(
    page,
    'package main\nfunc Sum(xs []int) int {\n\ttotal := 0\n\tfor _, x := range xs { total += x }\n\treturn total\n}\n',
  );
  await page.getByRole('button', { name: 'Check', exact: true }).click();
  await expect(page.getByText('All tests passed')).toBeVisible({ timeout: 30_000 });
});
