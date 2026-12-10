import { createServerClient, parseCookieHeader, serializeCookieHeader } from '@supabase/ssr';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { APIContext } from 'astro';

export function envVal(name: string): string | undefined {
  // process.env first for runtime SSR (Vercel preview/production) and test overrides.
  // Only fall back to Vite's import.meta.env in local dev so `astro build` never
  // serializes build-machine .env values into the serverless bundle.
  return process.env[name] ?? (import.meta.env.DEV ? import.meta.env?.[name] : undefined);
}

export function supabaseEnv(): { url: string; anonKey: string; serviceRoleKey?: string } | null {
  const url = envVal('SUPABASE_URL');
  const anonKey = envVal('SUPABASE_ANON_KEY');
  if (!url || !anonKey) return null;
  return {
    url,
    anonKey,
    serviceRoleKey: envVal('SUPABASE_SERVICE_ROLE_KEY'),
  };
}

export const isSupabaseConfigured = (): boolean => supabaseEnv() !== null;
export const isMockAuth = (): boolean =>
  !isSupabaseConfigured() && envVal('DEV_MOCK_AUTH') === '1';

/** Cookie-session Supabase client for the current request (@supabase/ssr). */
export function createRequestSupabase(context: APIContext): SupabaseClient {
  const env = supabaseEnv();
  if (!env) throw new Error('Supabase is not configured');
  const headers = new Headers(context.request.headers);
  // @supabase/ssr reads the request cookie header and writes via the
  // response-header hooks below.
  return createServerClient(env.url, env.anonKey, {
    cookies: {
      getAll() {
        const header = headers.get('Cookie') ?? '';
        return parseCookieHeader(header).filter((c) => c.name).map((c) => ({ name: c.name, value: c.value ?? '' }));
      },
      setAll(cookiesToSet: { name: string; value: string; options: Parameters<APIContext['cookies']['set']>[2] }[]) {
        for (const { name, value, options } of cookiesToSet) {
          context.cookies.set(name, value, options);
        }
      },
    },
  }) as unknown as SupabaseClient;
}

let adminClient: SupabaseClient | null = null;
export function createAdminSupabase(): SupabaseClient {
  const env = supabaseEnv();
  if (!env?.serviceRoleKey) throw new Error('SUPABASE_SERVICE_ROLE_KEY is not configured');
  adminClient ??= createClient(env.url, env.serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  return adminClient;
}

export { serializeCookieHeader };
