import { test, expect } from '@playwright/test';
import { getRemoteSupabaseConfig, signIn } from './helpers/auth.js';

test('middleware redirects anonymous visitors from dashboard, settings, milestone and portfolio pages', async ({
  page,
}) => {
  for (const [target, encoded] of [
    ['/dashboard', '%2Fdashboard'],
    ['/settings', '%2Fsettings'],
    ['/milestones/pulse-v0.1', '%2Fmilestones%2Fpulse-v0.1'],
    ['/portfolio', '%2Fportfolio'],
  ] as const) {
    await page.goto(target);
    await expect(page).toHaveURL(new RegExp(`/auth/signin\\?next=${encoded}$`));
  }
});

test('middleware protects API routes with 401 while keeping /api/me public', async ({ request }) => {
  const meRes = await request.get('/api/me');
  expect(meRes.status()).toBe(200);
  expect(await meRes.json()).toEqual({ user: null });

  const protectedCalls = [
    () => request.get('/api/progress'),
    () => request.post('/api/progress', { data: { lessonId: 'level-1-foundations/hello-go', blockId: 'q1' } }),
    () =>
      request.post('/api/progress/blocks', {
        data: { lessonId: 'level-1-foundations/hello-go', blockId: 'q1' },
      }),
    () => request.post('/api/progress/reset', { data: {} }),
    () => request.get('/api/milestones'),
    () => request.post('/api/milestones', { data: { milestoneId: 'pulse-v0.1', repoUrl: 'https://github.com/a/b' } }),
    () =>
      request.post('/api/run', {
        data: { exerciseId: 'ex-hello-print', mode: 'run', code: 'package main\nfunc main() {}' },
      }),
    () => request.post('/api/auth/delete', { data: { confirmation: 'DELETE' } }),
  ];

  for (const call of protectedCalls) {
    const res = await call();
    expect(res.status()).toBe(401);
    expect(await res.json()).toEqual({ error: 'unauthorized' });
  }
});

test('cancelled GitHub authorization callback shows message and leaves visitor signed out', async ({
  page,
}) => {
  await page.goto('/auth/callback?error=access_denied&error_description=The+user+cancelled+sign-in');
  await expect(page).toHaveURL(/\/auth\/signin\?error=cancelled/);
  await expect(page.getByText('Sign-in was cancelled. You can try again anytime.')).toBeVisible();

  const me = await page.evaluate(async () => {
    const r = await fetch('/api/me');
    return r.json();
  });
  expect(me).toEqual({ user: null });
});

test('GitHub OAuth sign-in returns visitor back to dashboard and preserves safe next route', async ({
  page,
}) => {
  // 1. Visitor opens /dashboard -> redirected to /auth/signin?next=%2Fdashboard
  await page.goto('/dashboard');
  await expect(page).toHaveURL(/\/auth\/signin\?next=%2Fdashboard/);

  // When backed by real Supabase (preview/staging), also confirm clicking "Sign in with GitHub"
  // initiates the PKCE OAuth redirect to Supabase /auth/v1/authorize?provider=github.
  if (getRemoteSupabaseConfig()) {
    let oauthAuthorizeUrl = '';
    await page.route('**/auth/v1/authorize**', async (route) => {
      oauthAuthorizeUrl = route.request().url();
      await route.fulfill({ status: 200, contentType: 'text/plain', body: 'intercepted' });
    });
    await page.getByRole('button', { name: 'Sign in with GitHub' }).click();
    await expect.poll(() => oauthAuthorizeUrl).toContain('provider=github');
    expect(oauthAuthorizeUrl).toContain('code_challenge=');
    const redirectTo = new URL(oauthAuthorizeUrl).searchParams.get('redirect_to') ?? '';
    expect(redirectTo).toContain('/auth/callback');
    expect(new URL(redirectTo).searchParams.get('next')).toBe('/dashboard');
    await page.unroute('**/auth/v1/authorize**');
    await page.goto('/auth/signin?next=%2Fdashboard');
  }

  // Complete sign-in and verify redirect back to /dashboard with active session.
  await signIn(page, 'e2e-oauth-dashboard', {
    useCurrentSignInPage: true,
    expectedUrl: /\/dashboard$/,
  });

  // Sign out, then verify deep-link redirect back to a protected milestone page.
  await page.getByRole('button', { name: 'Sign out' }).first().click();
  await expect(page).toHaveURL(/\/$/);

  await page.goto('/milestones/pulse-v0.1');
  await expect(page).toHaveURL(/\/auth\/signin\?next=%2Fmilestones%2Fpulse-v0\.1/);
  await signIn(page, 'e2e-oauth-milestone', {
    useCurrentSignInPage: true,
    expectedUrl: /\/milestones\/pulse-v0\.1$/,
  });

  // Sign out, then verify unsafe external ?next= falls back safely to /dashboard.
  await page.getByRole('button', { name: 'Sign out' }).first().click();
  await page.goto('/auth/signin?next=//evil.example');
  await signIn(page, 'e2e-oauth-safe', {
    useCurrentSignInPage: true,
    expectedUrl: /\/dashboard$/,
  });
});
