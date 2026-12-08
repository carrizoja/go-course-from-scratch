import type { APIRoute } from 'astro';
import { createAdminSupabase, isSupabaseConfigured, isMockAuth } from '../../../lib/supabase.js';
import { getRepository, json, requireUser, unauthorized } from '../../../lib/server.js';

export const POST: APIRoute = async (context) => {
  const user = requireUser(context);
  if (!user) return unauthorized();

  let confirmation = '';
  try {
    const body = (await context.request.json()) as { confirmation?: unknown };
    confirmation = typeof body.confirmation === 'string' ? body.confirmation : '';
  } catch {
    return json({ error: 'confirmation_required' }, 400);
  }
  if (confirmation !== 'DELETE') {
    return json({ error: 'confirmation_required', message: 'Type DELETE to confirm account deletion.' }, 400);
  }

  if (isSupabaseConfigured()) {
    // Service-role delete; FK cascades remove all learner data (design D2).
    const admin = createAdminSupabase();
    const { error } = await admin.auth.admin.deleteUser(user.id);
    if (error) return json({ error: 'delete_failed', message: error.message }, 500);
    await context.locals.supabase?.auth.signOut().catch(() => undefined);
  } else {
    await getRepository(context).deleteAllUserData(user.id);
  }
  if (isMockAuth()) context.cookies.delete('mock_user_id', { path: '/' });
  return json({ ok: true });
};
