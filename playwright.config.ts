import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30_000,
  globalTeardown: './tests/e2e/global-teardown.ts',
  use: { baseURL: process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:4321' },
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : {
        command: 'npm run dev -- --port 4321 --host 127.0.0.1',
        url: 'http://localhost:4321',
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
        env: {
          DEV_MOCK_AUTH: '1',
          SUPABASE_URL: '',
          SUPABASE_ANON_KEY: '',
          SUPABASE_SERVICE_ROLE_KEY: '',
        },
      },
});
