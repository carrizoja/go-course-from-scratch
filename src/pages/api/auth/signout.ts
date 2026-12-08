import type { APIRoute } from 'astro';
import { isSupabaseConfigured, isMockAuth } from '../../../lib/supabase.js';

export const POST: APIRoute = async (context) => {
  if (isSupabaseConfigured() && context.locals.supabase) {
    await context.locals.supabase.auth.signOut().catch(() => undefined);
  }
  if (isMockAuth()) {
    context.cookies.delete('mock_user_id', { path: '/' });
  }
  const wantsJson = (context.request.headers.get('accept') ?? '').includes('application/json');
  if (wantsJson) {
    return new Response(JSON.stringify({ ok: true }), {
      headers: { 'Content-Type': 'application/json' },
    });
  }
  return context.redirect('/');
};

export const GET: APIRoute = POST;
