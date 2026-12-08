import type { APIRoute } from 'astro';
import { createRequestSupabase, isSupabaseConfigured } from '../../lib/supabase.js';

export const GET: APIRoute = async (context) => {
  const url = new URL(context.request.url);
  const code = url.searchParams.get('code');
  const nextParam = url.searchParams.get('next') ?? '/dashboard';
  const next = nextParam.startsWith('/') ? nextParam : '/dashboard';

  if (url.searchParams.get('error')) {
    return context.redirect('/auth/signin?error=cancelled');
  }
  if (!isSupabaseConfigured()) {
    return context.redirect('/auth/signin');
  }
  const supabase = createRequestSupabase(context);
  if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return context.redirect('/auth/signin?error=cancelled');
    const user = data.user;
    if (user) {
      const meta = (user.user_metadata ?? {}) as Record<string, string>;
      // First sign-in creates the learner profile (learner-accounts spec).
      await supabase.from('profiles').upsert({
        user_id: user.id,
        github_login: meta.user_name ?? meta.preferred_username ?? null,
        display_name: meta.full_name ?? meta.name ?? null,
        avatar_url: meta.avatar_url ?? null,
      });
    }
  }
  return context.redirect(next);
};
