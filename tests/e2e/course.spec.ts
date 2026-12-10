import { test, expect } from '@playwright/test';
import { signIn } from './helpers/auth.js';

const LESSON = '/lessons/level-1-foundations/arrays-slices-and-maps';
const SLICES_ID = 'level-1-foundations/arrays-slices-and-maps';

test('course map lists levels, lessons in order, and milestones', async ({ page }) => {
  await page.goto('/');
  const headings = (await page.getByRole('heading', { level: 2 }).allTextContents()).map((h) => h.trim().replace(/\s+/g, ' '));
  expect(headings).toEqual([
    'Foundations',
    'Types and Errors',
    'Interfaces and Testing',
    'Concurrency',
    'Web and Data',
    'Production Go',
    'Distributed Go Optional',
  ]);
  await expect(page.getByRole('link', { name: 'Hello Go and the toolchain' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Publish|Pulse v0.1|CLI that checks/ }).first()).toBeVisible();
  const lessonLinks = page.locator('ol li a[href^="/lessons/"]');
  expect(await lessonLinks.count()).toBe(37);
  // Milestone at the end of Level 1 targets v0.1.
  await expect(page.getByText(/target tag v0\.1/)).toBeVisible();
  await expect(page.getByText(/target tag v1\.0/)).toBeVisible();
});

test('lesson page renders blocks in order with diagram alt text', async ({ page }) => {
  await page.goto(LESSON);
  await expect(page.getByText(/slice header holds a pointer/)).toBeVisible();
  const diagram = page.getByRole('figure');
  await expect(diagram).toBeVisible();
  await expect(diagram).toContainText('Slice header over a backing array');
  await page.locator('section[data-block="x1"]').scrollIntoViewIfNeeded();
  await expect(page.locator('.cm-content')).toContainText('func Sum');

  const textY = (await page.getByText(/Strings are bytes|Appending to a slice/).first().boundingBox())?.y ?? 0;
  const boxY = (await diagram.boundingBox())?.y ?? 0;
  const editorY = (await page.locator('.cm-content').boundingBox())?.y ?? 0;
  expect(textY).toBeLessThan(boxY);
  expect(boxY).toBeLessThan(editorY);
});

test('unknown lesson shows Lesson not found with a link back', async ({ page }) => {
  const res = await page.goto('/lessons/nope/nope');
  await expect(page.getByRole('heading', { name: 'Lesson not found' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Back to the course map' })).toBeVisible();
  expect(res?.status()).toBe(404);
});

test('visitors see the sign-in prompt and no Run/Check buttons', async ({ page }) => {
  await page.goto(LESSON);
  await page.locator('section[data-block="x1"]').scrollIntoViewIfNeeded();
  await expect(page.getByText('Sign in to run code and save progress')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Run', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Check', exact: true })).toHaveCount(0);
});

test('MCQ: wrong then correct answer, keyboard-only, saved for signed-in learner', async ({ page }) => {
  await signIn(page, 'e2e-mcq');
  await page.goto(LESSON);
  const form = page.locator(`form[data-block="q1"][data-hydrated="true"]`);
  await expect(form).toBeVisible();
  const wrong = form.getByLabel('start, middle, end');
  await wrong.focus();
  await page.keyboard.press('Space');
  await form.getByRole('button', { name: 'Check answer' }).focus();
  await page.keyboard.press('Enter');
  await expect(form).toContainText('Not quite');

  const correct = form.getByLabel('pointer, length, capacity');
  await correct.focus();
  await page.keyboard.press('Space');
  await form.getByRole('button', { name: 'Check answer' }).click();
  await expect(form).toContainText('Correct');

  // Completion persisted server-side (poll so async /api/progress/blocks completes over HTTPS).
  await expect
    .poll(async () => {
      const saved = await page.evaluate(async () => {
        const r = await fetch('/api/progress?course=1');
        const d = await r.json();
        return d.completions as { lessonId: string; blockId: string }[];
      });
      return saved.some((c) => c.lessonId === SLICES_ID && c.blockId === 'q1');
    })
    .toBe(true);
});

test('fill-in-the-blank trims whitespace and marks each blank', async ({ page }) => {
  await page.goto('/lessons/level-1-foundations/variables-constants-and-types');
  await page.waitForLoadState('networkidle');
  const form = page.locator('form[data-block="q1"]');
  await form.getByLabel('Blank 1').fill('  count := 0  ');
  await form.getByRole('button', { name: 'Check blanks' }).click();
  await expect(form).toContainText('Correct');
});

test('previous/next navigation crosses levels; first lesson has no Previous', async ({ page }) => {
  await page.goto('/lessons/level-1-foundations/hello-go');
  await expect(page.getByRole('link', { name: /Previous/ })).toHaveCount(0);
  await expect(page.getByRole('link', { name: /Next:/ })).toBeVisible();

  await page.goto('/lessons/level-1-foundations/strings-bytes-and-runes');
  await page.getByRole('link', { name: /Next: Structs and methods/ }).click();
  await expect(page).toHaveURL(/level-2-types-and-errors\/structs-and-methods/);
  await expect(page.getByRole('link', { name: /Previous: Strings, bytes and runes/ })).toBeVisible();
});

test('dashboard redirects anonymous visitors and shows the cancelled message', async ({ page }) => {
  await page.goto('/dashboard');
  await expect(page).toHaveURL(/\/auth\/signin\?next=%2Fdashboard/);
  await page.goto('/auth/signin?error=cancelled');
  await expect(page.getByText('Sign-in was cancelled. You can try again anytime.')).toBeVisible();
});

test('new signed-in learner sees an empty dashboard', async ({ page }) => {
  await signIn(page, 'e2e-newbie');
  await expect(page.getByText('0%', { exact: true }).first()).toBeVisible();
  await expect(page.getByRole('link', { name: 'Start Level 1' })).toBeVisible();
  await expect(page.getByText('0 of 6 milestones shipped')).toBeVisible();
  await expect(page.getByText('No attempts yet')).toBeVisible();
});

test('seeded learner sees Level 1 at 100% and overall progress', async ({ page }) => {
  const user = 'e2e-seeded';
  await signIn(page, user);
  // Complete both gradable blocks (q1, x1) of every Level 1 lesson.
  await page.evaluate(async () => {
    const lessons = [
      'hello-go', 'variables-constants-and-types', 'control-flow',
      'functions-and-multiple-returns', 'arrays-slices-and-maps', 'strings-bytes-and-runes',
    ];
    for (const slug of lessons) {
      for (const blockId of ['q1', 'x1']) {
        await fetch('/api/progress/blocks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lessonId: `level-1-foundations/${slug}`, blockId }),
        });
      }
    }
  });
  await page.goto('/dashboard');
  await expect(page.getByText('Foundations')).toBeVisible();
  await expect(page.getByText('100%').first()).toBeVisible();
  const overall = await page.locator('text=18%').first().textContent();
  expect(overall).toBe('18%'); // 12 of 68 non-bonus gradable blocks
  await expect(page.getByText(/Continue:/)).toBeVisible();
});

test('editor keeps drafts across reload and reset restores starter after confirmation', async ({ page }) => {
  await signIn(page, 'e2e-editor');
  await page.goto(LESSON);
  await page.locator('section[data-block="x1"]').scrollIntoViewIfNeeded();
  const editor = page.locator('.cm-content');
  await editor.click();
  await page.keyboard.press('Control+a');
  await page.keyboard.type('// my edited draft');
  await page.reload();
  await page.locator('section[data-block="x1"]').scrollIntoViewIfNeeded();
  await expect(page.locator('.cm-content')).toContainText('my edited draft');

  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await page.getByRole('button', { name: 'Confirm reset' }).click();
  await expect(page.locator('.cm-content')).toContainText('func Sum');
});

test('Run uses the API, shows output, and disables buttons while running', async ({ page }) => {
  await signIn(page, 'e2e-runner');
  await page.route('**/api/run', async (route) => {
    await new Promise((r) => setTimeout(r, 600));
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ ok: true, output: 'hello, gopher\n', errors: '', vetErrors: '' }),
    });
  });
  await page.goto('/lessons/level-1-foundations/hello-go');
  await page.locator('section[data-block="x1"]').scrollIntoViewIfNeeded();
  await page.waitForLoadState('networkidle');
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Check', exact: true })).toBeDisabled();
  await expect(page.getByTestId('run-output')).toContainText('hello, gopher');
  await expect(page.getByRole('button', { name: 'Run', exact: true })).toBeEnabled();
});

test('failed progress save shows the warning and retries until it succeeds', async ({ page }) => {
  await signIn(page, 'e2e-retry');
  let attempts = 0;
  await page.route('**/api/progress/blocks', async (route) => {
    attempts += 1;
    if (attempts <= 2) {
      await route.abort();
      return;
    }
    await route.continue();
  });
  await page.goto(LESSON);
  await page.waitForLoadState('networkidle');
  const form = page.locator('form[data-block="q1"]');
  await form.getByLabel('pointer, length, capacity').check();
  await form.getByRole('button', { name: 'Check answer' }).click();
  await expect(form).toContainText('Correct');
  await expect(form.getByText("Couldn't save your progress. We'll retry automatically."))
    .toBeVisible({ timeout: 10_000 });
  await expect
    .poll(async () =>
      page.evaluate(async () => {
        const r = await fetch('/api/progress?course=1');
        const d = await r.json();
        return (d.completions as { blockId: string }[]).some((c) => c.blockId === 'q1');
      }),
    )
    .toBe(true);
});

test('sign out ends the session and protects the dashboard again', async ({ page }) => {
  await signIn(page, 'e2e-signout');
  await page.getByRole('button', { name: 'Sign out' }).first().click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto('/dashboard');
  await expect(page).toHaveURL(/\/auth\/signin/);
});

test('progress reset returns dashboard to 0% and keeps the account signed in', async ({ page }) => {
  const user = 'e2e-reset';
  await signIn(page, user);
  await page.evaluate(async () => {
    await fetch('/api/progress/blocks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lessonId: 'level-1-foundations/hello-go', blockId: 'q1' }),
    });
  });
  await page.goto('/settings');
  await expect(page.locator('[data-settings-hydrated="true"]')).toBeVisible();
  await page.getByRole('button', { name: 'Reset progress', exact: true }).click();
  await page.getByRole('button', { name: 'Yes, reset everything' }).click();
  await page.waitForNavigation({ waitUntil: 'load' }).catch(() => undefined);
  await page.goto('/dashboard');
  await expect(page.getByText('0%', { exact: true }).first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
});

test('account deletion requires typing DELETE and wipes progress', async ({ page }) => {
  const user = 'e2e-delete';
  await signIn(page, user);
  await page.evaluate(async () => {
    await fetch('/api/progress/blocks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lessonId: 'level-1-foundations/hello-go', blockId: 'q1' }),
    });
  });
  await page.goto('/settings');
  await expect(page.locator('[data-settings-hydrated="true"]')).toBeVisible();
  const deleteBtn = page.getByRole('button', { name: 'Delete account', exact: true });
  await expect(deleteBtn).toBeDisabled();
  await page.getByLabel(/Type DELETE/).fill('DELETE');
  await expect(deleteBtn).toBeEnabled();
  // Cancel path first: clearing re-disables.
  await page.getByLabel(/Type DELETE/).fill('');
  await expect(deleteBtn).toBeDisabled();
  await page.getByLabel(/Type DELETE/).fill('DELETE');
  await deleteBtn.click();
  await expect(page).toHaveURL(/\/$/);

  await signIn(page, user);
  await expect(page.getByText('0%', { exact: true }).first()).toBeVisible();
});

test('milestone brief shows goal, checklist, tag and links; invalid URL refused', async ({ page }) => {
  await signIn(page, 'e2e-milestone');
  await page.goto('/milestones/pulse-v0.1');
  await expect(page.getByText('Target tag:')).toBeVisible();
  await expect(page.locator('code', { hasText: 'v0.1' }).first()).toBeVisible();
  await expect(page.getByRole('link', { name: 'Hello Go and the toolchain' })).toBeVisible();
  await page.getByLabel(/GitHub repository URL/).fill('https://gitlab.com/ana/pulse');
  await page.getByRole('button', { name: /Submit & verify/ }).click();
  await expect(page.getByText('Enter a public GitHub repository URL, like https://github.com/you/pulse.'))
    .toBeVisible();
});

test('portfolio kit is locked before v1.0 verification', async ({ page }) => {
  await signIn(page, 'e2e-kit');
  await page.goto('/portfolio');
  await expect(page.getByText(/unlocks after milestone/)).toBeVisible();
  await expect(page.getByRole('link', { name: /v1.0 milestone/ })).toBeVisible();
});

test('heatmap cells are keyboard focusable with date and count', async ({ page }) => {
  await signIn(page, 'e2e-heatmap');
  await page.goto('/dashboard');
  const heatmap = page.getByTestId('heatmap');
  await expect(heatmap).toBeVisible();
  const firstCell = heatmap.locator('button').first();
  await firstCell.focus();
  await expect(firstCell).toBeFocused();
  const label = await firstCell.getAttribute('aria-label');
  expect(label).toMatch(/\d{4}-\d{2}-\d{2}: \d+ activit/);
  await expect(page.getByText(/Weekly activity summary/)).toBeVisible();
});
