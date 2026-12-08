import type { APIRoute } from 'astro';
import { json } from '../../lib/server.js';

export const GET: APIRoute = (context) => json({ user: context.locals.user ?? null });
