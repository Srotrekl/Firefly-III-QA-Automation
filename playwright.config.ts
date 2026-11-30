import { defineConfig, devices } from '@playwright/test';
import { userStateFiles } from './src/auth-files';
// sets the id of this test run before the workers start
import './src/data/run-id';
import { env } from './src/env';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: env.appUrl,
    locale: 'en-US',
    timezoneId: 'Europe/Prague',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'setup',
      testDir: './tests/setup',
      testMatch: '**/*.setup.ts',
    },
    {
      name: 'api',
      testDir: './tests/api',
      testMatch: '**/*.api.spec.ts',
      grepInvert: /@exclusive/,
      dependencies: ['setup'],
    },
    {
      name: 'ui-chromium',
      testDir: './tests/ui',
      testMatch: '**/*.ui.spec.ts',
      dependencies: ['setup'],
      use: { ...devices['Desktop Chrome'], storageState: userStateFiles.a },
    },
    {
      name: 'db',
      testDir: './tests/db',
      testMatch: '**/*.db.spec.ts',
      dependencies: ['setup'],
    },
    {
      // tests that disturb others (finding F-004): one at a time, after everything else
      name: 'api-exclusive',
      testDir: './tests/api',
      testMatch: '**/*.api.spec.ts',
      grep: /@exclusive/,
      workers: 1,
      dependencies: ['api', 'ui-chromium', 'db'],
    },
  ],
});
