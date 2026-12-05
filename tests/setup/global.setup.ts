// Global setup: prepares the two test users, their logged-in browser sessions and API tokens.
// User A is the owner (the first user). User B is a second user for the security tests.
// Safe to run again and again: whatever already exists is reused.
// All page texts were checked in the running application, Firefly III 6.7.14.
import {
  expect,
  test as setup,
  type APIRequestContext,
  type Browser,
  type Page,
} from '@playwright/test';
import { allowWebhooks, setRegistrationClosed } from '../../src/api/configuration';
import { apiHeaders } from '../../src/api/headers';
import { markTourAsSeen, tourSeenPreferenceKeys } from '../../src/api/preferences';
import type { AboutUserResponse } from '../../src/api/types';
import { listUsers } from '../../src/api/users';
import { readSavedToken, saveToken, userStateFiles, type UserKey } from '../../src/auth-files';
import { env } from '../../src/env';

// every step needs the one before it
setup.describe.configure({ mode: 'serial' });

setup('user A exists and is logged in', async ({ page }) => {
  // on an empty database Firefly III redirects /login to /register
  await page.goto('/login');

  if (new URL(page.url()).pathname === '/register') {
    await register(page, 'a');
  } else {
    await logIn(page, 'a');
  }
  await finishLogin(page, 'a');
});

setup('API token of user A exists and works', async ({ browser, request }) => {
  await ensureToken(browser, request, 'a');
});

setup('user B exists and is logged in', async ({ page, playwright, baseURL }) => {
  const ownerApi = await playwright.request.newContext({
    baseURL,
    extraHTTPHeaders: apiHeaders(readSavedToken('a')),
  });

  const users = await listUsers(ownerApi);
  if (users.some((user) => user.email === env.users.b.email)) {
    await page.goto('/login');
    await logIn(page, 'b');
  } else {
    await registerWhileOwnerAllowsIt(page, ownerApi, 'b');
  }
  // also repairs an earlier run that was stopped while the registration was open
  await setRegistrationClosed(ownerApi, true);
  await ownerApi.dispose();

  await finishLogin(page, 'b');
});

setup('API token of user B exists and works', async ({ browser, request }) => {
  await ensureToken(browser, request, 'b');
});

setup('webhooks are enabled', async ({ playwright, baseURL }) => {
  const ownerApi = await playwright.request.newContext({
    baseURL,
    extraHTTPHeaders: apiHeaders(readSavedToken('a')),
  });
  await allowWebhooks(ownerApi);
  await ownerApi.dispose();
});

// UI tests do not test the first-time "Shepherd" tour; without this, it covers the page in an overlay
// the moment a brand-new session (sessions.setup.ts gives every worker slot its own) first visits a
// page, intercepting clicks indefinitely on at least one page where it has no visible close button
// (docs/LEARNING.md, OPEN_QUESTIONS.md).
setup('the first-time tour is marked as seen for both users', async ({ playwright, baseURL }) => {
  for (const user of ['a', 'b'] as const) {
    const api = await playwright.request.newContext({
      baseURL,
      extraHTTPHeaders: apiHeaders(readSavedToken(user)),
    });
    for (const key of tourSeenPreferenceKeys) {
      await markTourAsSeen(api, key);
    }
    await api.dispose();
  }
});

/** The owner opens the registration only for this one step. */
async function registerWhileOwnerAllowsIt(
  page: Page,
  ownerApi: APIRequestContext,
  user: UserKey,
): Promise<void> {
  await setRegistrationClosed(ownerApi, false);
  try {
    await page.goto('/register');
    await register(page, user);
    await expect(page).not.toHaveURL(/\/register$/);
  } finally {
    await setRegistrationClosed(ownerApi, true);
  }
}

async function register(page: Page, user: UserKey): Promise<void> {
  const { email, password } = env.users[user];
  await page.getByRole('textbox', { name: 'Email address' }).fill(email);
  await page.getByRole('textbox', { name: 'Password', exact: true }).fill(password);
  await page.getByRole('textbox', { name: 'Password (again)' }).fill(password);
  await page.getByRole('button', { name: 'Register' }).click();
}

async function logIn(page: Page, user: UserKey): Promise<void> {
  const { email, password } = env.users[user];
  await page.getByRole('textbox', { name: 'Email address' }).fill(email);
  await page.getByRole('textbox', { name: 'Password' }).fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

/** Checks the login, completes the first-time setup if needed and saves the session. */
async function finishLogin(page: Page, user: UserKey): Promise<void> {
  await expect(
    page,
    'Login failed. If the database holds a different user, run "npm run env:down" and start again.',
  ).not.toHaveURL(/\/(login|register)$/);

  // until the first-time setup is finished, "/" redirects to /new-user
  await page.goto('/');
  if (new URL(page.url()).pathname === '/new-user') {
    await completeFirstTimeSetup(page, user);
  }
  await expect(page.getByRole('link', { name: 'Net worth' })).toBeVisible();

  await page.context().storageState({ path: userStateFiles[user] });
}

/** Firefly III asks for a first bank account. The default currency (EUR) is kept. */
async function completeFirstTimeSetup(page: Page, user: UserKey): Promise<void> {
  await page.getByRole('textbox', { name: 'Bank name' }).fill(`QA Setup Bank ${user}`);
  // "Balance" is required, but its label is not connected to the field: it is the first number field
  await page.getByRole('spinbutton').first().fill('0');
  await page.getByRole('button', { name: 'Submit' }).click();
}

/** Reuses the saved token of the user, or creates a new one on the profile page. */
async function ensureToken(
  browser: Browser,
  request: APIRequestContext,
  user: UserKey,
): Promise<void> {
  const savedToken = readSavedToken(user);
  if (savedToken && (await tokenBelongsTo(request, savedToken, user))) {
    return;
  }

  const context = await browser.newContext({ storageState: userStateFiles[user] });
  const token = await createPersonalAccessToken(await context.newPage());
  await context.close();

  expect(await tokenBelongsTo(request, token, user), 'the new token must work').toBe(true);
  saveToken(user, token);
}

async function createPersonalAccessToken(page: Page): Promise<string> {
  // the buttons work only after the page has loaded the list of existing tokens
  const tokenList = page.waitForResponse(
    (response) =>
      response.url().endsWith('/oauth/personal-access-tokens') &&
      response.request().method() === 'GET',
  );
  await page.goto('/profile/oauth');
  await tokenList;

  // the page shows this control twice, both open the same dialog
  await page.getByText('Create new token').first().click();
  const createDialog = page.getByRole('dialog').filter({ hasText: 'Create token' });
  // the "Name" label is not connected to the field, it is the only text field in the dialog
  await createDialog.getByRole('textbox').fill('qa-automation');
  await createDialog.getByRole('button', { name: 'Create', exact: true }).click();

  const tokenBox = page
    .getByRole('dialog')
    .filter({ hasText: 'Here is your new personal access token' })
    .getByRole('textbox');
  await expect(tokenBox).toHaveValue(/\S/);
  return tokenBox.inputValue();
}

async function tokenBelongsTo(
  request: APIRequestContext,
  token: string,
  user: UserKey,
): Promise<boolean> {
  const response = await request.get('/api/v1/about/user', {
    headers: apiHeaders(token),
    // an invalid token must show up as 401 and not be followed to a login page
    maxRedirects: 0,
  });
  if (response.status() === 401) {
    return false;
  }
  expect(response.status(), 'unexpected answer while checking the token').toBe(200);
  const body = (await response.json()) as AboutUserResponse;
  return body.data.attributes.email === env.users[user].email;
}
