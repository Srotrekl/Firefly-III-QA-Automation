// The one login scenario that cannot trigger the throttle (finding F-011): a single successful
// sign-in, and the one without any sign-in at all (TC-AUTH-05). Scenarios with a wrong password live in tests/ui/throttle/ instead (TC-AUTH-03, TC-AUTH-07).
import { expect } from '@playwright/test';
import { test } from '../../src/fixtures/session.fixtures';
import { LoginPage } from '../../src/pages/login.page';
import { env } from '../../src/env';

test.describe('Login', { tag: ['@regression'], lock: 'ui-browser-exclusive' }, () => {
  // the project's own storageState (already logged in as user A) must not apply here
  test.use({ storageState: { cookies: [], origins: [] } });

  test('TC-AUTH-04 Valid credentials log the user in', async ({ page }) => {
    // Arrange
    const login = new LoginPage(page);
    await login.goto();

    // Act
    await login.signIn(env.users.a.email, env.users.a.password);

    // Assert
    await login.expectSignedIn();
  });

  test('TC-AUTH-05 Anonymous visitor is redirected to login', async ({
    page,
    browser,
    baseURL,
    ownStorageStateA,
  }) => {
    // Arrange: the same pages that must be closed to a visitor. User A, signed in, can open them.
    const addresses = ['/accounts/asset', '/budgets', '/profile'];
    const signedIn = await browser.newContext({ baseURL, storageState: ownStorageStateA });
    const signedInPage = await signedIn.newPage();
    for (const address of addresses) {
      await signedInPage.goto(address);
      await expect(signedInPage, `positive control: ${address}`).toHaveURL(address);
    }
    await signedIn.close();

    for (const address of addresses) {
      // Act: no cookies, no saved session
      await page.goto(address);

      // Assert: sent to the login form instead of the page
      await expect(page, address).toHaveURL(/\/login$/);
      await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
    }
  });
});
