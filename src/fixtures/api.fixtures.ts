// Ready-made API clients for tests. Playwright creates them before a test and closes them after it.
import type { APIRequestContext } from '@playwright/test';
import { apiHeaders } from '../api/headers';
import { TokenManager } from '../api/tokens';
import { readSavedToken, userStateFiles, type UserKey } from '../auth-files';
import { test as base } from './session.fixtures';

function savedToken(user: UserKey): string {
  const token = readSavedToken(user);
  if (!token) {
    throw new Error(
      `No API token of user "${user}" in .auth/. The "setup" project must run first.`,
    );
  }
  return token;
}

interface ApiFixtures {
  /** API client with the token of user A, who owns the test data. */
  api: APIRequestContext;
  /** API client of user B, a second user who must not reach anything of user A. */
  apiB: APIRequestContext;
  /** API client without any token or cookie. */
  anonymousApi: APIRequestContext;
  /** Creates and revokes personal access tokens, as user A or B in a logged-in session. */
  tokensOf: (user: UserKey) => Promise<TokenManager>;
}

export const test = base.extend<ApiFixtures>({
  api: async ({ playwright, baseURL }, use) => {
    const context = await playwright.request.newContext({
      baseURL,
      extraHTTPHeaders: apiHeaders(savedToken('a')),
    });
    await use(context);
    await context.dispose();
  },
  apiB: async ({ playwright, baseURL }, use) => {
    const context = await playwright.request.newContext({
      baseURL,
      extraHTTPHeaders: apiHeaders(savedToken('b')),
    });
    await use(context);
    await context.dispose();
  },
  tokensOf: async ({ playwright, baseURL }, use) => {
    const sessions: APIRequestContext[] = [];
    await use(async (user) => {
      const web = await playwright.request.newContext({
        baseURL,
        storageState: userStateFiles[user],
      });
      sessions.push(web);
      return TokenManager.open(web);
    });
    for (const web of sessions) {
      await web.dispose();
    }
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
