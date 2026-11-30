// Ready-made API clients for tests. Playwright creates them before a test and closes them after it.
import { test as base, type APIRequestContext } from '@playwright/test';
import { apiHeaders } from '../api/headers';
import { readSavedToken } from '../auth-files';

interface ApiFixtures {
  /** API client logged in with the test user's token. */
  api: APIRequestContext;
  /** API client without any token or cookie. */
  anonymousApi: APIRequestContext;
}

export const test = base.extend<ApiFixtures>({
  api: async ({ playwright, baseURL }, use) => {
    const token = readSavedToken();
    if (!token) {
      throw new Error('No API token in .auth/token.json. The "setup" project must run first.');
    }
    const context = await playwright.request.newContext({
      baseURL,
      extraHTTPHeaders: apiHeaders(token),
    });
    await use(context);
    await context.dispose();
  },
  anonymousApi: async ({ playwright, baseURL }, use) => {
    const context = await playwright.request.newContext({
      baseURL,
      extraHTTPHeaders: apiHeaders(),
    });
    await use(context);
    await context.dispose();
  },
});

export { expect } from '@playwright/test';
