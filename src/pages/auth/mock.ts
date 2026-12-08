import type { APIRoute } from 'astro';
import { isMockAuth } from '../../lib/supabase.js';

export const POST: APIRoute = async (context) => {
  if (!isMockAuth()) return context.redirect('/auth/signin');
  const form = await context.request.formData().catch(() => null);
  const userId = String(form?.get('userId') ?? 'demo-user').trim() || 'demo-user';
  const next = String(form?.get('next') ?? '/dashboard');
  context.cookies.set('mock_user_id', userId, { path: '/', httpOnly: true, sameSite: 'lax' });
  return context.redirect(next.startsWith('/') ? next : '/dashboard');
};
