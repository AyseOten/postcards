import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end tests in a real browser (ADR 0009 asked for them before release; ADR 0020).
 * They run against the production build (`pnpm build` first), on an Android phone (Chromium), an
 * iPhone (WebKit, as Safari) and desktop Chrome, Firefox and Safari (2026-12-09: cross-browser),
 * so CSS, pointer and touch behaviour that jsdom cannot see is covered in every engine.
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
    // Every browser on an iPhone uses WebKit, so this is what most Turkish iPhone users get.
    { name: 'iphone', use: { ...devices['iPhone 14'] } },
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'], viewport: { width: 1280, height: 800 } },
    },
    {
      name: 'safari',
      use: { ...devices['Desktop Safari'], viewport: { width: 1280, height: 800 } },
    },
  ],
  webServer: {
    command: `pnpm exec next start -p ${PORT}`,
    url: `http://127.0.0.1:${PORT}/tr`,
    reuseExistingServer: !CI,
    timeout: 60_000,
  },
});
