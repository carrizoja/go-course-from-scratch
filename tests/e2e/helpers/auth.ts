import { expect, type Page } from '@playwright/test';
import { createServerClient } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';

export const E2E_RUN_TAG = process.env.E2E_RUN_TAG ?? 'playwright-e2e';

interface RemoteSupabaseConfig {
  url: string;
  anonKey: string;
  serviceRoleKey: string;
}

export function getRemoteSupabaseConfig(): RemoteSupabaseConfig | null {
  if (!process.env.PLAYWRIGHT_BASE_URL) return null;
  const url = process.env.E2E_SUPABASE_URL ?? process.env.SUPABASE_URL;
  const anonKey = process.env.E2E_SUPABASE_ANON_KEY ?? process.env.SUPABASE_ANON_KEY;
  const serviceRoleKey =
    process.env.E2E_SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anonKey || !serviceRoleKey) return null;
  return { url, anonKey, serviceRoleKey };
}

function userCredentials(userKey: string) {
  const slug = userKey.toLowerCase().replace(/[^a-z0-9-]/g, '-');
  const suffix = process.pid;
  return {
    email: `e2e-${slug}-${suffix}@e2e-go-course.example.com`,
    password: `E2e-GoCourse-${suffix}-#9A!`,
    githubLogin: slug,
    displayName: `E2E ${userKey}`,
  };
}

async function issueSupabaseSessionCookies(
  cfg: RemoteSupabaseConfig,
  userKey: string,
): Promise<{ name: string; value: string }[]> {
  const admin = createClient(cfg.url, cfg.serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const creds = userCredentials(userKey);

  // Create user if missing (or recreated after /api/auth/delete); ignore conflict if already present.
  await admin.auth.admin.createUser({
    email: creds.email,
    password: creds.password,
    email_confirm: true,
    user_metadata: {
      user_name: creds.githubLogin,
      full_name: creds.displayName,
      e2e_temp: true,
      e2e_run_tag: E2E_RUN_TAG,
    },
  });

  const cookieJar = new Map<string, string>();
  const ssr = createServerClient(cfg.url, cfg.anonKey, {
    cookies: {
      getAll() {
        return Array.from(cookieJar.entries()).map(([name, value]) => ({ name, value }));
      },
      setAll(cookiesToSet: { name: string; value: string }[]) {
        for (const { name, value } of cookiesToSet) {
          if (value) cookieJar.set(name, value);
          else cookieJar.delete(name);
        }
      },
    },
  });

  const signInRes = await ssr.auth.signInWithPassword({
    email: creds.email,
    password: creds.password,
  });

  if (signInRes.error) {
    // Fallback via magiclink OTP verification in case password login is disabled on staging.
    const linkRes = await admin.auth.admin.generateLink({
      type: 'magiclink',
      email: creds.email,
    });
    if (linkRes.error || !linkRes.data?.properties?.hashed_token) {
      throw new Error(
        `Failed to establish Supabase e2e session: ${signInRes.error.message} / ${linkRes.error?.message ?? 'no hashed_token'}`,
      );
    }
    const otpRes = await ssr.auth.verifyOtp({
      token_hash: linkRes.data.properties.hashed_token,
      type: 'magiclink',
    });
    if (otpRes.error) {
      throw new Error(`Failed to verify Supabase e2e OTP: ${otpRes.error.message}`);
    }
  }

  return Array.from(cookieJar.entries()).map(([name, value]) => ({ name, value }));
}

export interface SignInOptions {
  /** Stay on the current /auth/signin?next=... page instead of navigating to /auth/signin first. */
  useCurrentSignInPage?: boolean;
  /** Expected URL pattern after sign-in completes (defaults to /\/dashboard/). */
  expectedUrl?: RegExp;
  /** Wait for networkidle after landing (useful when TzSync reloads dashboard). */
  waitForNetworkIdle?: boolean;
}

export async function signIn(page: Page, userId = 'e2e-user', options: SignInOptions = {}) {
  const expectedUrl = options.expectedUrl ?? /\/dashboard/;
  const remoteCfg = getRemoteSupabaseConfig();

  if (!options.useCurrentSignInPage) {
    await page.goto('/auth/signin');
  }

  if (remoteCfg) {
    const currentUrl = new URL(page.url());
    const rawNext = currentUrl.searchParams.get('next');
    const cookies = await issueSupabaseSessionCookies(remoteCfg, userId);
    const origin = `${currentUrl.protocol}//${currentUrl.host}`;
    await page.context().addCookies(
      cookies.map((c) => ({
        name: c.name,
        value: c.value,
        url: origin,
        sameSite: 'Lax' as const,
      })),
    );
    const callbackPath =
      rawNext !== null ? `/auth/callback?next=${encodeURIComponent(rawNext)}` : '/auth/callback';
    await page.goto(callbackPath);
  } else {
    await page.getByLabel(/Demo user id/).fill(userId);
    await page.getByRole('button', { name: /Sign in with GitHub/ }).click();
  }

  await expect(page).toHaveURL(expectedUrl);
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
  if (options.waitForNetworkIdle) {
    await page.waitForLoadState('networkidle');
  }
}
