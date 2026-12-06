import { defineConfig, devices } from '@playwright/test';
import { userStateFiles } from './src/auth-files';
import { consoleReporter } from './src/console-reporter';
// sets the id of this test run before the workers start
import './src/data/run-id';
import { env } from './src/env';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  // the HTML report is published: without this, CI would add the commit author's e-mail and the diff
  captureGitInfo: { commit: false, diff: false },
  reporter: [
    consoleReporter(),
    ['html', { open: 'never' }],
    // read by scripts/build-dashboard.ts
    ['json', { outputFile: 'test-results/results.json' }],
  ],
  use: {
    baseURL: env.appUrl,
    locale: 'en-US',
    timezoneId: 'Europe/Prague',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'setup',
      testDir: './tests/setup',
      testMatch: '**/*.setup.ts',
    },
    {
      // signs in once per worker slot, for both users, before any UI test needs its own session
      // (session.fixtures.ts); serial and throttle-aware, see tests/ui/sessions/sessions.setup.ts
      name: 'sessions-setup',
      testDir: './tests/ui/sessions',
      testMatch: '**/*.setup.ts',
      dependencies: ['setup'],
    },
    {
      name: 'api',
      testDir: './tests/api',
      testMatch: '**/*.api.spec.ts',
      grepInvert: /@exclusive/,
      // api.fixtures.ts builds on session.fixtures.ts (its "api"/"apiB" fixtures do not use it
      // directly, but the project's own "storageState" fixture is still resolved for every test that
      // extends it, so the per-worker session files from sessions-setup must already exist)
      dependencies: ['setup', 'sessions-setup'],
    },
    {
      name: 'ui-chromium',
      testDir: './tests/ui',
      testMatch: '**/*.ui.spec.ts',
      // these run alone, in the ui-auth-throttle project below (finding F-011)
      testIgnore: '**/throttle/**',
      // "@exclusive" tests (e.g. TC-SEC-04, which toggles the application-wide single_user_mode
      // setting) run alone, in ui-chromium-exclusive below, for the same reason as F-004
      grepInvert: /@exclusive/,
      // "api" is also a dependency, not just "setup"/"sessions-setup": with neither depending on the
      // other, Playwright ran both at once, and the application's PHP-FPM pool (capped at 20 worker
      // processes, not ours to raise) could not keep up with both sets of requests together — a
      // UI test submitting a form timed out waiting for the page's own response (docs/LEARNING.md).
      dependencies: ['setup', 'sessions-setup', 'api'],
      // the default for a test that does not import src/fixtures/session.fixtures.ts (directly or
      // through data.fixtures.ts / ui.fixtures.ts): those get a session of their own per worker
      // instead, so that concurrent workers never share one Laravel session (see that file)
      use: { ...devices['Desktop Chrome'], storageState: userStateFiles.a },
    },
    {
      // UI tests that disturb others by changing application-wide configuration (e.g.
      // single_user_mode): one at a time, after everything else that could read or rely on it
      name: 'ui-chromium-exclusive',
      testDir: './tests/ui',
      testMatch: '**/*.ui.spec.ts',
      testIgnore: '**/throttle/**',
      grep: /@exclusive/,
      workers: 1,
      dependencies: ['setup', 'sessions-setup', 'api', 'ui-chromium'],
      use: { ...devices['Desktop Chrome'], storageState: userStateFiles.a },
    },
    {
      name: 'db',
      testDir: './tests/db',
      testMatch: '**/*.db.spec.ts',
      // integrity.db.spec.ts creates its own data over the API first (data.fixtures.ts, built on
      // session.fixtures.ts), so this needs the same dependencies as "api" below, not just "setup"
      dependencies: ['setup', 'sessions-setup'],
    },
    {
      // tests that disturb others (finding F-004): one at a time, after everything else
      name: 'api-exclusive',
      testDir: './tests/api',
      testMatch: '**/*.api.spec.ts',
      grep: /@exclusive/,
      workers: 1,
      dependencies: ['api', 'ui-chromium', 'ui-chromium-exclusive', 'db'],
    },
    {
      // resets the login throttle (finding F-011) before the throttle tests run
      name: 'ui-auth-throttle-setup',
      testDir: './tests/ui/throttle',
      testMatch: '**/*.setup.ts',
      teardown: 'ui-auth-throttle-teardown',
    },
    {
      // resets the login throttle again after the throttle tests, win or lose
      name: 'ui-auth-throttle-teardown',
      testDir: './tests/ui/throttle',
      testMatch: '**/*.teardown.ts',
    },
    {
      // login attempts through the real form, one at a time, after everything else: a throttled
      // login answers with an HTTP 500 for every client, not just this one (finding F-011)
      name: 'ui-auth-throttle',
      testDir: './tests/ui/throttle',
      testMatch: '**/*.ui.spec.ts',
      workers: 1,
      fullyParallel: false,
      dependencies: [
        'ui-auth-throttle-setup',
        'api',
        'ui-chromium',
        'ui-chromium-exclusive',
        'db',
        'api-exclusive',
      ],
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
