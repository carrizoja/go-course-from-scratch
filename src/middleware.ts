import { defineMiddleware } from 'astro:middleware';
import { createRequestSupabase, isSupabaseConfigured, isMockAuth } from './lib/supabase.js';
import { unauthorized } from './lib/server.js';

const PROTECTED_PREFIXES = ['/dashboard', '/settings', '/portfolio', '/milestones'];
const PUBLIC_API_PATHS = new Set(['/api/me', '/api/auth/signout']);

/**
 * Auth middleware (design D2): resolves the Supabase cookie session into
 * locals.user, guards learner-only pages with a redirect to /auth/signin,
 * and rejects unauthenticated requests to protected /api/* routes with 401.
 * DEV_MOCK_AUTH=1 enables a cookie-based demo user for local e2e only,
 * when no Supabase project is configured.
 */
export const onRequest = defineMiddleware(async (context, next) => {
  const { locals, cookies, url } = context;
  locals.user = null;

  if (context.isPrerendered) {
    return next();
  }

  const pathname = url.pathname;
  const cleanPath = pathname.replace(/\/+$/, '') || '/';

  if (isSupabaseConfigured()) {
    try {
      const supabase = createRequestSupabase(context);
      locals.supabase = supabase;
      const { data } = await supabase.auth.getUser();
      if (data.user) {
        const meta = (data.user.user_metadata ?? {}) as Record<string, string>;
        locals.user = {
          id: data.user.id,
          email: data.user.email ?? undefined,
          name: meta.full_name ?? meta.name,
          avatarUrl: meta.avatar_url,
          githubLogin: meta.user_name ?? meta.preferred_username,
        };
      }
    } catch {
      locals.user = null;
    }
  } else if (isMockAuth()) {
    const uid = cookies.get('mock_user_id')?.value;
    if (uid) {
      locals.user = { id: uid, name: 'Demo Gopher', githubLogin: 'demo-gopher' };
    }
  }

  const isApiRoute = cleanPath === '/api' || cleanPath.startsWith('/api/');
  if (isApiRoute) {
    if (!PUBLIC_API_PATHS.has(cleanPath) && !locals.user) {
      return unauthorized();
    }
    return next();
  }

  const isProtected = PROTECTED_PREFIXES.some((p) => cleanPath === p || cleanPath.startsWith(`${p}/`));
  if (isProtected && !locals.user) {
    const nextParam = encodeURIComponent(`${pathname}${url.search}`);
    return context.redirect(`/auth/signin?next=${nextParam}`);
  }

  return next();
});
