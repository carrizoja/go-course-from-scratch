import { defineMiddleware } from 'astro:middleware';
import { createRequestSupabase, isSupabaseConfigured, isMockAuth } from './lib/supabase.js';

const PROTECTED_PREFIXES = ['/dashboard', '/settings', '/portfolio', '/milestones'];

/**
 * Auth middleware (design D2): resolves the Supabase cookie session into
 * locals.user and guards learner-only pages. API routes are guarded by
 * their own handlers (they return 401 JSON instead of redirects).
 * DEV_MOCK_AUTH=1 enables a cookie-based demo user for local e2e only,
 * when no Supabase project is configured.
 */
export const onRequest = defineMiddleware(async (context, next) => {
  const { request, locals, cookies, url } = context;
  locals.user = null;

  const pathname = url.pathname;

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

  const isProtected = PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  if (isProtected && !locals.user && !pathname.startsWith('/api/')) {
    const nextParam = encodeURIComponent(pathname);
    return context.redirect(`/auth/signin?next=${nextParam}`);
  }

  return next();
});
