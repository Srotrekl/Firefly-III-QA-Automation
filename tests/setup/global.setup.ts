// Global setup: prepares the test user, the logged-in browser session and the API token.
// Safe to run again and again: whatever already exists is reused.
// All page texts were checked in the running application, Firefly III 6.7.14.
import { expect, test as setup, type APIRequestContext, type Page } from '@playwright/test';
import { apiHeaders } from '../../src/api/headers';
import type { AboutUserResponse } from '../../src/api/types';
import { readSavedToken, saveToken, userStateFile } from '../../src/auth-files';
import { env } from '../../src/env';

// the token needs the logged-in session from the first step
setup.describe.configure({ mode: 'serial' });

setup('user for testing exists and is logged in', async ({ page }) => {
  // on an empty database Firefly III redirects /login to /register
  await page.goto('/login');

  if (new URL(page.url()).pathname === '/register') {
    await register(page);
  } else {
    await logIn(page);
  }
  await expect(
    page,
    'Login failed. If the database holds a different user, run "npm run env:down" and start again.',
  ).not.toHaveURL(/\/(login|register)$/);

  // until the first-time setup is finished, "/" redirects to /new-user
  await page.goto('/');
  if (new URL(page.url()).pathname === '/new-user') {
    await completeFirstTimeSetup(page);
  }
  await expect(page.getByRole('link', { name: 'Net worth' })).toBeVisible();

  await page.context().storageState({ path: userStateFile });
});

setup('API token exists and works', async ({ browser, request }) => {
  const savedToken = readSavedToken();
  if (savedToken && (await tokenBelongsToTestUser(request, savedToken))) {
    return;
  }

  const context = await browser.newContext({ storageState: userStateFile });
  const token = await createPersonalAccessToken(await context.newPage());
  await context.close();

  expect(await tokenBelongsToTestUser(request, token), 'the new token must work').toBe(true);
  saveToken(token);
});

async function register(page: Page): Promise<void> {
  await page.getByRole('textbox', { name: 'Email address' }).fill(env.testUserEmail);
  await page.getByRole('textbox', { name: 'Password', exact: true }).fill(env.testUserPassword);
  await page.getByRole('textbox', { name: 'Password (again)' }).fill(env.testUserPassword);
  await page.getByRole('button', { name: 'Register' }).click();
}

async function logIn(page: Page): Promise<void> {
  await page.getByRole('textbox', { name: 'Email address' }).fill(env.testUserEmail);
  await page.getByRole('textbox', { name: 'Password' }).fill(env.testUserPassword);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

/** Firefly III asks for a first bank account. The default currency (EUR) is kept. */
async function completeFirstTimeSetup(page: Page): Promise<void> {
  await page.getByRole('textbox', { name: 'Bank name' }).fill('QA Setup Bank');
  // "Balance" is required, but its label is not connected to the field: it is the first number field
  await page.getByRole('spinbutton').first().fill('0');
  await page.getByRole('button', { name: 'Submit' }).click();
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

async function tokenBelongsToTestUser(request: APIRequestContext, token: string): Promise<boolean> {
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
  return body.data.attributes.email === env.testUserEmail;
}
