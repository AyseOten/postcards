import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end tests in a real browser (ADR 0009 asked for them before release; ADR 0020).
 * They run against the production build (`pnpm build` first), on a phone with touch and on a
 * desktop, so CSS, pointer and touch behaviour that jsdom cannot see is covered.
 */
const PORT = 3200;
const CI = Boolean(process.env.CI);

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  reporter: CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    locale: 'tr-TR',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'phone', use: { ...devices['Pixel 7'] } },
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
    },
  ],
  webServer: {
    command: `pnpm exec next start -p ${PORT}`,
    url: `http://127.0.0.1:${PORT}/tr`,
    reuseExistingServer: !CI,
    timeout: 60_000,
  },
});
