import { afterEach, describe, expect, it, vi } from 'vitest';
import { safeRedirectPath } from '../src/domain/redirect.js';
import { POST as mockSignIn } from '../src/pages/auth/mock.js';

async function signInWithNext(next: string): Promise<string | undefined> {
  const form = new FormData();
  form.set('next', next);
  const request = new Request('http://localhost/auth/mock', { method: 'POST', body: form });
  let location: string | undefined;
  const context = {
    request,
    cookies: { set: () => {} },
    redirect: (to: string) => {
      location = to;
      return new Response(null, { status: 302, headers: { Location: to } });
    },
  };
  await mockSignIn(context as never);
  return location;
}

describe('sign-in redirect route', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('never redirects off-site after sign-in', async () => {
    vi.stubEnv('SUPABASE_URL', '');
    vi.stubEnv('DEV_MOCK_AUTH', '1');
    expect(await signInWithNext('//evil.example')).toBe('/dashboard');
    expect(await signInWithNext('/lessons/l1/hello-go')).toBe('/lessons/l1/hello-go');
  });
});

describe('safeRedirectPath', () => {
  it.each(['/dashboard', '/lessons/l1/hello-go', '/milestones?id=v0.1#brief', '/'])(
    'keeps same-site path %s',
    (next) => {
      expect(safeRedirectPath(next)).toBe(next);
    },
  );

  it.each([
    '//evil.example',
    '//evil.example/dashboard',
    '/\\evil.example',
    '\\\\evil.example',
    'https://evil.example',
    'javascript:alert(1)',
    'dashboard',
    '',
    '/\tevil',
  ])('falls back to /dashboard for unsafe target %j', (next) => {
    expect(safeRedirectPath(next)).toBe('/dashboard');
  });

  it('falls back to /dashboard when next is missing', () => {
    expect(safeRedirectPath(null)).toBe('/dashboard');
    expect(safeRedirectPath(undefined)).toBe('/dashboard');
  });

  it('uses the given fallback', () => {
    expect(safeRedirectPath('//evil.example', '/')).toBe('/');
  });
});
