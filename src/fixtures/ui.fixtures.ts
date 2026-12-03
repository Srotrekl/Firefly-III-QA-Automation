// UI fixtures built on top of the data ones: a second browser context for user B, for security
// tests that need both users logged in within the same test (see session.fixtures.ts for why each
// worker gets its own session instead of sharing .auth/user-b.json across all of them).
import { test as base } from './data.fixtures';

interface UiFixtures {
  /** A second page, logged in as user B, for security tests that need both users in one test. */
  pageB: import('@playwright/test').Page;
}

export const test = base.extend<UiFixtures>({
  pageB: async ({ browser, baseURL, ownStorageStateB }, use) => {
    const context = await browser.newContext({ baseURL, storageState: ownStorageStateB });
    const page = await context.newPage();
    await use(page);
    await context.close();
  },
});

export { expect } from '@playwright/test';
