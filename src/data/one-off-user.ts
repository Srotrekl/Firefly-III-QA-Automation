// A one-off user "C" for the tests that change the account itself (registration rules, two-factor
// authentication, signing out other sessions). Users A and B must never be used for that: their
// sessions and settings are shared by every other test. Every test that needs C gets a new one, with
// an e-mail and a password nobody has seen before, and the fixture in lifecycle.fixtures.ts deletes
// the user again, also when the test fails.
import { randomBytes } from 'node:crypto';
import type { APIRequestContext, Browser, BrowserContext } from '@playwright/test';
import { setRegistrationClosed } from '../api/configuration';
import { RegisterPage } from '../pages/register.page';

export interface OneOffUser {
  email: string;
  /** 24 characters: well above the minimum of 16 that Firefly III demands at registration. */
  password: string;
}

/**
 * A browser session with no cookies. browser.newContext() applies the saved session of user A from
 * the project settings unless told otherwise, so every session of these tests is created here.
 */
export function newGuestContext(browser: Browser, baseURL: string | undefined) {
  return browser.newContext({ baseURL, storageState: { cookies: [], origins: [] } });
}

export function newOneOffUser(): OneOffUser {
  return {
    email: `qa-user-c-${randomBytes(4).toString('hex')}@example.com`,
    password: randomBytes(18).toString('base64url'),
  };
}

/**
 * The owner opens the registration only for this one step, as in TC-SEC-04, and closes it again
 * whatever happens. Returns a browser session of the new user, signed in and past the first-time
 * setup. The caller closes it.
 */
export async function registerOneOffUser(
  browser: Browser,
  ownerApi: APIRequestContext,
  baseURL: string | undefined,
  user: OneOffUser,
): Promise<BrowserContext> {
  const context = await newGuestContext(browser, baseURL);
  try {
    await setRegistrationClosed(ownerApi, false);
    try {
      const page = await context.newPage();
      const register = new RegisterPage(page);
      await register.goto();
      await register.fillForm(user.email, user.password);
      await register.submit();
    } finally {
      await setRegistrationClosed(ownerApi, true);
    }
    await new RegisterPage(await context.newPage()).completeFirstTimeSetup();
  } catch (error) {
    await context.close();
    throw error;
  }
  return context;
}
