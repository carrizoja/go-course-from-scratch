import { createClient } from '@supabase/supabase-js';
import { E2E_RUN_TAG, getRemoteSupabaseConfig } from './helpers/auth.js';

export default async function globalTeardown() {
  const cfg = getRemoteSupabaseConfig();
  if (!cfg) return;

  const admin = createClient(cfg.url, cfg.serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data, error } = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
  if (error || !data?.users) return;

  for (const user of data.users) {
    const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
    const isTemp =
      meta.e2e_temp === true ||
      meta.e2e_run_tag === E2E_RUN_TAG ||
      (user.email?.endsWith('@e2e-go-course.example.com') ?? false);
    if (isTemp) {
      await admin.auth.admin.deleteUser(user.id).catch(() => undefined);
    }
  }
}
