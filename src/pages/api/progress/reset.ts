import type { APIRoute } from 'astro';
import { getRepository, json, requireUser, unauthorized } from '../../../lib/server.js';

export const POST: APIRoute = async (context) => {
  const user = requireUser(context);
  if (!user) return unauthorized();
  await getRepository(context).resetProgress(user.id);
  return json({ ok: true });
};
