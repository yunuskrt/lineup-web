import { defineConfig, devices } from '@playwright/test';
import { targetOf } from '@/e2e/support/target';

export default defineConfig({
  testDir: 'e2e',
  testMatch: '**/*.spec.ts',
  fullyParallel: true,
  workers: 4,
  // A test that needs it is reported as flaky
  retries: 1,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    // Throws on any address off the list, before a browser opens
    baseURL: targetOf(process.env.E2E_URL),
    locale: 'en-GB',
    actionTimeout: 15_000,
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'wake', testMatch: '**/wake.setup.ts' },
    {
      name: 'desktop',
      use: devices['Desktop Chrome'],
      dependencies: ['wake'],
    },
    {
      name: 'phone',
      grep: /@phone/,
      use: devices['iPhone 15'],
      dependencies: ['wake'],
    },
  ],
});
