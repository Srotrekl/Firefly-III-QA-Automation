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
  // only in CI, and only once: retrying locally would hide a real bug behind a second, clean attempt
  // while the first failure's trace/screenshot is still on screen; a test that needs a retry to pass
  // in CI is named as flaky by ci-reporter.ts, which is how phase 5a's "0 flaky" DoD is checked
  retries: process.env.CI ? 1 : 0,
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
      // signs in once per worker slot, for both users, before any Chromium UI test needs its own
      // session (session.fixtures.ts); serial and throttle-aware, see
      // tests/ui/sessions/sessions.setup.ts. One real login per slot and user, serially, so this
      // single test can run close to the default 30s timeout already with 8 worker slots (16 logins);
      // raised here instead of in the base config, which otherwise should stay at Playwright's default
      // for every other, much shorter test.
      name: 'sessions-setup-chromium',
      testDir: './tests/ui/sessions',
      testMatch: '**/*.setup.ts',
      dependencies: ['setup'],
      timeout: 60_000,
      use: { ...devices['Desktop Chrome'] },
    },
    {
      // same, for Firefox (phase 5a); depends on the Chromium batch instead of running alongside it,
      // because the login throttle (finding F-011) is shared by client IP, not by browser — two
      // batches of logins at once could trip it exactly like too many workers of one browser could.
      // Firefox's own actions measured slower than Chromium's here (21s vs. a 30s timeout with 8
      // slots), so this needs the same raised timeout.
      name: 'sessions-setup-firefox',
      testDir: './tests/ui/sessions',
      testMatch: '**/*.setup.ts',
      dependencies: ['setup', 'sessions-setup-chromium'],
      timeout: 60_000,
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'api',
      testDir: './tests/api',
      testMatch: '**/*.api.spec.ts',
      grepInvert: /@exclusive/,
      // api.fixtures.ts builds on session.fixtures.ts (its "api"/"apiB" fixtures do not use it
      // directly, but the project's own "storageState" fixture is still resolved for every test that
      // extends it, so the per-worker session files from sessions-setup must already exist). Depends
      // on both browsers' session setup (phase 5a), not just Chromium's: with neither sessions-setup
      // project depending on the other, Playwright started "api" as soon as Chromium's logins were
      // done, running it alongside Firefox's own batch of logins — a real browser signing in is still
      // real load on the application's PHP-FPM pool (capped at 20 worker processes, not ours to
      // raise), which could occasionally return a 500 to an unrelated concurrent request (the same
      // kind of pre-existing concurrency bug as F-002, confirmed with "api" alone staying stable at
      // --repeat-each=5, see docs/phase-reports/FAZE-5A.md).
      dependencies: ['setup', 'sessions-setup-chromium', 'sessions-setup-firefox'],
    },
    {
      name: 'ui-chromium',
      testDir: './tests/ui',
      testMatch: '**/*.ui.spec.ts',
      // these run alone, in the ui-auth-throttle projects below (finding F-011)
      testIgnore: ['**/throttle/**', '**/lifecycle/**'],
      // "@exclusive" tests (e.g. TC-SEC-04, which toggles the application-wide single_user_mode
      // setting) run alone, in ui-chromium-exclusive below, for the same reason as F-004
      grepInvert: /@exclusive/,
      // "api" is also a dependency, not just "setup"/"sessions-setup-chromium": with neither
      // depending on the other, Playwright ran both at once, and the application's PHP-FPM pool
      // (capped at 20 worker processes, not ours to raise) could not keep up with both sets of
      // requests together — a UI test submitting a form timed out waiting for the page's own
      // response (docs/LEARNING.md).
      dependencies: ['setup', 'sessions-setup-chromium', 'api'],
      // the default for a test that does not import src/fixtures/session.fixtures.ts (directly or
      // through data.fixtures.ts / ui.fixtures.ts): those get a session of their own per worker
      // instead, so that concurrent workers never share one Laravel session (see that file)
      use: { ...devices['Desktop Chrome'], storageState: userStateFiles.a },
    },
    {
      // same scenarios, on Firefox (phase 5a). Does NOT depend on ui-chromium: that dependency
      // (removed in review of PR #16) meant a single failing Chromium UI test skipped every Firefox
      // UI test too ("did not run", not a real failure, but hiding real coverage) — confirmed by a
      // scratch two-project repro of Playwright's own dependency-skip semantics, unrelated to this
      // project's tests. The two browsers' UI runs still never add load to the app at the same
      // time — same PHP-FPM capacity limit as "api" above — but now via test.describe's "lock"
      // option ({ lock: 'ui-browser-exclusive' }, set on every top-level describe() in tests/ui/*.
      // ui.spec.ts and tests/ui/smoke.ui.spec.ts, Playwright 1.64+). A lock only enforces mutual
      // exclusion in run order; unlike "dependencies", one locked test failing does not skip the
      // other's locked tests. See docs/LEARNING.md, Fáze 5a.
      name: 'ui-firefox',
      testDir: './tests/ui',
      testMatch: '**/*.ui.spec.ts',
      testIgnore: ['**/throttle/**', '**/lifecycle/**'],
      grepInvert: /@exclusive/,
      dependencies: ['setup', 'sessions-setup-firefox', 'api'],
      use: { ...devices['Desktop Firefox'], storageState: userStateFiles.a },
    },
    {
      // UI tests that disturb others by changing application-wide configuration (e.g.
      // single_user_mode): one at a time, after everything else that could read or rely on it.
      // This "after everything else" ordering is the dependency's real job here (not PHP-FPM load
      // avoidance), so it keeps "ui-chromium"/"ui-firefox" as dependencies, unlike the edge removed
      // from "ui-firefox" above — a single non-exclusive UI test failing is an acceptable reason to
      // skip the exclusive tests, since they would otherwise run against a possibly-inconsistent
      // config anyway.
      name: 'ui-chromium-exclusive',
      testDir: './tests/ui',
      testMatch: '**/*.ui.spec.ts',
      testIgnore: ['**/throttle/**', '**/lifecycle/**'],
      grep: /@exclusive/,
      workers: 1,
      dependencies: ['setup', 'sessions-setup-chromium', 'api', 'ui-chromium', 'ui-firefox'],
      use: { ...devices['Desktop Chrome'], storageState: userStateFiles.a },
    },
    {
      name: 'ui-firefox-exclusive',
      testDir: './tests/ui',
      testMatch: '**/*.ui.spec.ts',
      testIgnore: ['**/throttle/**', '**/lifecycle/**'],
      grep: /@exclusive/,
      workers: 1,
      dependencies: [
        'setup',
        'sessions-setup-firefox',
        'api',
        'ui-firefox',
        'ui-chromium-exclusive',
      ],
      use: { ...devices['Desktop Firefox'], storageState: userStateFiles.a },
    },
    {
      name: 'db',
      testDir: './tests/db',
      testMatch: '**/*.db.spec.ts',
      // integrity.db.spec.ts creates its own data over the API first (data.fixtures.ts, built on
      // session.fixtures.ts), so this adds real load on the application too; depends on "api" (and,
      // through it, both sessions-setup projects) for the same reason "ui-chromium" does above
      // (phase 5a) — not just "setup"
      dependencies: ['setup', 'sessions-setup-chromium', 'api'],
    },
    {
      // tests that disturb others (finding F-004): one at a time, after everything else
      name: 'api-exclusive',
      testDir: './tests/api',
      testMatch: '**/*.api.spec.ts',
      grep: /@exclusive/,
      workers: 1,
      dependencies: [
        'api',
        'ui-chromium',
        'ui-firefox',
        'ui-chromium-exclusive',
        'ui-firefox-exclusive',
        'db',
      ],
    },
    {
      // tests that really sign in, sign out or register a one-off user (TC-AUTH-06, -08, -09 and
      // TC-SEC-08). The login throttle (finding F-011) counts every sign-in per client address, so
      // like the throttle tests below they run one at a time, after everything else, and clear the
      // throttle before each test. Anything that changes an account uses a one-off user C, never A or B.
      name: 'ui-lifecycle',
      testDir: './tests/ui/lifecycle',
      testMatch: '**/*.ui.spec.ts',
      workers: 1,
      fullyParallel: false,
      dependencies: [
        'setup',
        'sessions-setup-chromium',
        'sessions-setup-firefox',
        'api',
        'ui-chromium',
        'ui-firefox',
        'ui-chromium-exclusive',
        'ui-firefox-exclusive',
        'db',
        'api-exclusive',
      ],
      use: { ...devices['Desktop Chrome'] },
    },
    {
      // the same, on Firefox, after the Chromium run: the throttle is shared by client IP, not by browser
      name: 'ui-lifecycle-firefox',
      testDir: './tests/ui/lifecycle',
      testMatch: '**/*.ui.spec.ts',
      workers: 1,
      fullyParallel: false,
      dependencies: [
        'setup',
        'sessions-setup-chromium',
        'sessions-setup-firefox',
        'api',
        'ui-chromium',
        'ui-firefox',
        'ui-chromium-exclusive',
        'ui-firefox-exclusive',
        'db',
        'api-exclusive',
        'ui-lifecycle',
      ],
      use: { ...devices['Desktop Firefox'] },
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
        'ui-firefox',
        'ui-chromium-exclusive',
        'ui-firefox-exclusive',
        'db',
        'api-exclusive',
        'ui-lifecycle',
        'ui-lifecycle-firefox',
      ],
      use: { ...devices['Desktop Chrome'] },
    },
    {
      // same throttle scenarios, on Firefox (phase 5a); after the Chromium throttle project, not
      // alongside it — the throttle these clear and trip is shared by client IP, not by browser
      name: 'ui-auth-throttle-firefox',
      testDir: './tests/ui/throttle',
      testMatch: '**/*.ui.spec.ts',
      workers: 1,
      fullyParallel: false,
      dependencies: [
        'ui-auth-throttle-setup',
        'api',
        'ui-chromium',
        'ui-firefox',
        'ui-chromium-exclusive',
        'ui-firefox-exclusive',
        'db',
        'api-exclusive',
        'ui-auth-throttle',
      ],
      use: { ...devices['Desktop Firefox'] },
    },
  ],
});
