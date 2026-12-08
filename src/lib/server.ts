import type { APIContext } from 'astro';
import type { ProgressRepository } from '../ports/index.js';
import { memoryRepo } from '../adapters/memoryRepo.js';
import { SupabaseProgressRepository } from '../adapters/supabaseRepo.js';
import { isSupabaseConfigured, isMockAuth } from './supabase.js';

export function getRepository(context: Pick<APIContext, 'locals'>): ProgressRepository {
  if (isSupabaseConfigured() && context.locals.supabase) {
    return new SupabaseProgressRepository(context.locals.supabase);
  }
  return memoryRepo;
}

export function requireUser(context: Pick<APIContext, 'locals'>) {
  return context.locals.user ?? null;
}

export const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

export const unauthorized = () => json({ error: 'unauthorized' }, 401);

export function mockUserId(context: APIContext): string | null {
  if (!isMockAuth()) return null;
  return context.cookies.get('mock_user_id')?.value ?? null;
}

export const MAX_CODE_BYTES = 64 * 1024;
