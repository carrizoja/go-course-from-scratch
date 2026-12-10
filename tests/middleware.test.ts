import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('astro:middleware', () => ({
  defineMiddleware: <T>(fn: T) => fn,
}));

import { onRequest } from '../src/middleware.js';

function makeContext(pathname: string, cookieMap: Record<string, string> = {}) {
  const url = new URL(`http://localhost:4321${pathname}`);
  const locals: Record<string, unknown> = { user: null };
  return {
    request: new Request(url.toString()),
    locals,
    url,
    cookies: {
      get: (name: string) => (cookieMap[name] ? { value: cookieMap[name] } : undefined),
      set: vi.fn(),
      delete: vi.fn(),
    },
    redirect: (to: string) => new Response(null, { status: 302, headers: { Location: to } }),
  };
}

describe('auth middleware', () => {
  afterEach(() => vi.unstubAllEnvs());

  it.each([
    ['/dashboard', '/auth/signin?next=%2Fdashboard'],
    ['/settings', '/auth/signin?next=%2Fsettings'],
    ['/milestones', '/auth/signin?next=%2Fmilestones'],
    ['/milestones/pulse-v0.1', '/auth/signin?next=%2Fmilestones%2Fpulse-v0.1'],
    ['/portfolio', '/auth/signin?next=%2Fportfolio'],
  ])('redirects anonymous visitors from %s to %s', async (pathname, expectedLocation) => {
    vi.stubEnv('SUPABASE_URL', '');
    vi.stubEnv('SUPABASE_ANON_KEY', '');
    vi.stubEnv('DEV_MOCK_AUTH', '1');

    const next = vi.fn(async () => new Response('ok', { status: 200 }));
    const res = await (onRequest as unknown as (ctx: unknown, next: () => Promise<Response>) => Promise<Response>)(
      makeContext(pathname),
      next,
    );

    expect(res.status).toBe(302);
    expect(res.headers.get('Location')).toBe(expectedLocation);
    expect(next).not.toHaveBeenCalled();
  });

  it.each([
    '/api/run',
    '/api/progress',
    '/api/progress/blocks',
    '/api/progress/reset',
    '/api/milestones',
    '/api/auth/delete',
  ])('rejects anonymous requests to protected API route %s with 401 JSON', async (pathname) => {
    vi.stubEnv('SUPABASE_URL', '');
    vi.stubEnv('SUPABASE_ANON_KEY', '');
    vi.stubEnv('DEV_MOCK_AUTH', '1');

    const next = vi.fn(async () => new Response('ok', { status: 200 }));
    const res = await (onRequest as unknown as (ctx: unknown, next: () => Promise<Response>) => Promise<Response>)(
      makeContext(pathname),
      next,
    );

    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: 'unauthorized' });
    expect(next).not.toHaveBeenCalled();
  });

  it.each(['/', '/lessons/level-1-foundations/hello-go', '/auth/signin', '/auth/callback', '/api/me', '/api/auth/signout'])(
    'allows anonymous requests through to public route %s',
    async (pathname) => {
      vi.stubEnv('SUPABASE_URL', '');
      vi.stubEnv('SUPABASE_ANON_KEY', '');
      vi.stubEnv('DEV_MOCK_AUTH', '1');

      const next = vi.fn(async () => new Response('ok', { status: 200 }));
      const res = await (onRequest as unknown as (ctx: unknown, next: () => Promise<Response>) => Promise<Response>)(
        makeContext(pathname),
        next,
      );

      expect(res.status).toBe(200);
      expect(next).toHaveBeenCalledOnce();
    },
  );

  it('allows signed-in users onto protected pages and API routes', async () => {
    vi.stubEnv('SUPABASE_URL', '');
    vi.stubEnv('SUPABASE_ANON_KEY', '');
    vi.stubEnv('DEV_MOCK_AUTH', '1');

    for (const pathname of ['/dashboard', '/settings', '/milestones/pulse-v0.1', '/api/progress', '/api/run']) {
      const ctx = makeContext(pathname, { mock_user_id: 'gopher-1' });
      const next = vi.fn(async () => new Response('ok', { status: 200 }));
      const res = await (onRequest as unknown as (ctx: unknown, next: () => Promise<Response>) => Promise<Response>)(
        ctx,
        next,
      );
      expect(res.status).toBe(200);
      expect(ctx.locals.user).toEqual(expect.objectContaining({ id: 'gopher-1' }));
      expect(next).toHaveBeenCalledOnce();
    }
  });

  it('skips request header and cookie inspection during static prerendering', async () => {
    const ctx = {
      ...makeContext('/lessons/level-1-foundations/hello-go'),
      isPrerendered: true,
      get request(): Request {
        throw new Error('request headers must not be read on prerendered routes');
      },
    };
    const next = vi.fn(async () => new Response('prerendered', { status: 200 }));
    const res = await (onRequest as unknown as (ctx: unknown, next: () => Promise<Response>) => Promise<Response>)(
      ctx,
      next,
    );
    expect(res.status).toBe(200);
    expect(next).toHaveBeenCalledOnce();
  });

  it.each([
    ['/dashboard/', '/auth/signin?next=%2Fdashboard%2F'],
    ['/settings//', '/auth/signin?next=%2Fsettings%2F%2F'],
    ['/milestones/pulse-v0.1?msg=invalid', '/auth/signin?next=%2Fmilestones%2Fpulse-v0.1%3Fmsg%3Dinvalid'],
  ])(
    'normalizes trailing slashes and preserves query strings when redirecting %s to %s',
    async (pathname, expectedLocation) => {
      vi.stubEnv('SUPABASE_URL', '');
      vi.stubEnv('SUPABASE_ANON_KEY', '');
      vi.stubEnv('DEV_MOCK_AUTH', '1');

      const next = vi.fn(async () => new Response('ok', { status: 200 }));
      const res = await (onRequest as unknown as (ctx: unknown, next: () => Promise<Response>) => Promise<Response>)(
        makeContext(pathname),
        next,
      );

      expect(res.status).toBe(302);
      expect(res.headers.get('Location')).toBe(expectedLocation);
      expect(next).not.toHaveBeenCalled();
    },
  );

  it.each(['/api', '/api/', '/api/run/', '/api/unknown', '/api/progress/blocks/'])(
    'rejects anonymous requests to trailing-slash, root, or unknown API path %s with 401',
    async (pathname) => {
      vi.stubEnv('SUPABASE_URL', '');
      vi.stubEnv('SUPABASE_ANON_KEY', '');
      vi.stubEnv('DEV_MOCK_AUTH', '1');

      const next = vi.fn(async () => new Response('ok', { status: 200 }));
      const res = await (onRequest as unknown as (ctx: unknown, next: () => Promise<Response>) => Promise<Response>)(
        makeContext(pathname),
        next,
      );

      expect(res.status).toBe(401);
      expect(await res.json()).toEqual({ error: 'unauthorized' });
      expect(next).not.toHaveBeenCalled();
    },
  );

  it.each(['/api/me/', '/api/auth/signout/', '/api-docs', '/dashboard-overview', '///'])(
    'allows anonymous requests to trailing-slash public API routes and non-matching prefix lookalikes (%s)',
    async (pathname) => {
      vi.stubEnv('SUPABASE_URL', '');
      vi.stubEnv('SUPABASE_ANON_KEY', '');
      vi.stubEnv('DEV_MOCK_AUTH', '1');

      const next = vi.fn(async () => new Response('ok', { status: 200 }));
      const res = await (onRequest as unknown as (ctx: unknown, next: () => Promise<Response>) => Promise<Response>)(
        makeContext(pathname),
        next,
      );

      expect(res.status).toBe(200);
      expect(next).toHaveBeenCalledOnce();
    },
  );
});
