// Logs in once per worker slot, for both users, before any UI test runs.
//
// This used to happen lazily inside worker-scoped fixtures (session.fixtures.ts), with every worker
// signing in both users as soon as it started. Under --workers=8 that was up to 16 login POSTs from
// this one machine within a few seconds, and Firefly III's login throttle (finding F-011, see
// OPEN_QUESTIONS.md) counts every attempt, successful or not, keyed only by client IP: 5 per minute,
// shared by every user and worker on this machine. Logging in here instead, one at a time, with the
// throttle cleared before every batch of attempts, keeps it from ever being tripped by the test run
// itself.
// Phase 5a: this project exists once per browser (sessions-setup-chromium, sessions-setup-firefox,
// playwright.config.ts), one depending on the other so their logins never overlap — the throttle
// below is shared by client IP, not by browser, so two of these running at once could trip it exactly
// like too many workers of one browser could.
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { test as setup } from '@playwright/test';
import { workerStateFile, type BrowserKey, type UserKey } from '../../../src/auth-files';
import { clearApplicationCache } from '../../../src/docker';
import { env } from '../../../src/env';
import { LoginPage } from '../../../src/pages/login.page';

const users: UserKey[] = ['a', 'b'];
// Firefly III's login throttle allows 5 attempts per minute per client IP (see OPEN_QUESTIONS.md);
// clearing it before every batch of this many logins keeps a long run from ever reaching that limit.
const loginsPerThrottleReset = 4;

setup(
  'a session is signed in for every worker slot',
  async ({ browser, browserName }, testInfo) => {
    await signInEverySlot(browser, browserName as BrowserKey, testInfo.config.workers);
  },
);

async function signInEverySlot(
  browser: import('@playwright/test').Browser,
  browserName: BrowserKey,
  slots: number,
): Promise<void> {
  const logins: Array<{ user: UserKey; slot: number }> = [];
  for (let slot = 0; slot < slots; slot++) {
    for (const user of users) {
      logins.push({ user, slot });
    }
  }

  for (let i = 0; i < logins.length; i++) {
    if (i % loginsPerThrottleReset === 0) {
      await clearApplicationCache();
    }
    const { user, slot } = logins[i];
    await signInAndSave(browser, browserName, user, slot);
  }
}

async function signInAndSave(
  browser: import('@playwright/test').Browser,
  browserName: BrowserKey,
  user: UserKey,
  slot: number,
): Promise<void> {
  const { email, password } = env.users[user];
  const context = await browser.newContext({
    baseURL: env.appUrl,
    storageState: { cookies: [], origins: [] },
  });
  const page = await context.newPage();
  const login = new LoginPage(page);
  await login.goto();
  await login.signIn(email, password);
  await login.expectSignedIn();
  const file = workerStateFile(user, browserName, slot);
  mkdirSync(path.dirname(file), { recursive: true });
  await context.storageState({ path: file });
  await context.close();
}
