// Signing in and out. These tests really sign in, and Firefly III's login throttle counts every
// sign-in, successful or not, per client address (F-011): so they live in their own projects
// (playwright.config.ts), run one at a time after everything else, and clear the throttle before
// each test, like tests/ui/throttle/. Anything that changes an account uses a one-off user C.
import { newGuestContext, registerOneOffUser } from '../../../src/data/one-off-user';
import { clearApplicationCache } from '../../../src/docker';
import { env } from '../../../src/env';
import { expectApplication, expectNoApplication, signOut } from '../../../src/pages/app-shell';
import { expect, test } from '../../../src/fixtures/lifecycle.fixtures';
import { LoginPage } from '../../../src/pages/login.page';
import { ProfilePage } from '../../../src/pages/profile.page';

test.beforeEach(async () => {
  await clearApplicationCache();
});

test.describe('Sessions', { tag: ['@regression', '@security'] }, () => {
  test('TC-AUTH-06 Protected page is not accessible after logout', async ({ browser, baseURL }) => {
    // Arrange: a sign-in of its own, so that logging out cannot affect the saved sessions that other
    // tests use
    const context = await newGuestContext(browser, baseURL);
    const page = await context.newPage();
    const login = new LoginPage(page);
    await login.goto();
    await login.signIn(env.users.a.email, env.users.a.password);
    await login.expectSignedIn();
    // positive control: before the logout the protected page opens
    await expectApplication(page, '/accounts/asset');

    // Act
    await signOut(page);

    // Assert: the same page now sends the visitor to the login form
    await page.goto('/accounts/asset');
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
    await expectNoApplication(page, '/accounts/asset');
    await context.close();
  });

  test('TC-SEC-08 User can log out all other sessions', async ({
    browser,
    baseURL,
    api,
    userC,
  }) => {
    // Arrange: two sessions of the same one-off user, the first registers, the second signs in
    const first = await registerOneOffUser(browser, api, baseURL, userC);
    const second = await newGuestContext(browser, baseURL);
    try {
      const firstPage = await first.newPage();
      const secondPage = await second.newPage();
      const login = new LoginPage(secondPage);
      await login.goto();
      await login.signIn(userC.email, userC.password);
      await login.expectSignedIn();
      // positive control: before the action both sessions have access
      await expectApplication(firstPage, '/accounts/asset');
      await expectApplication(secondPage, '/accounts/asset');

      // Act: the first session logs out all other sessions
      const profile = new ProfilePage(firstPage);
      await profile.logoutOtherSessions(userC.password);

      // Assert: the application reports success and the first session keeps its access
      await expect(profile.successMessage()).toBeVisible();
      await expectApplication(firstPage, '/accounts/asset');

      // Firefly III 6.7.14 reports success but leaves the other session signed in (F-015, fixed in
      // a later version). Declared here, after the setup and the positive controls, so that a
      // failure in any of them still fails the test normally.
      test.fail(
        true,
        'F-015: 6.7.14 leaves the other sessions signed in after "Logout all other sessions"',
      );

      // Assert: the second session has lost its access
      await secondPage.goto('/accounts/asset');
      await expect(secondPage).toHaveURL(/\/login$/);
      await expectNoApplication(secondPage, '/accounts/asset');
    } finally {
      await first.close();
      await second.close();
    }
  });
});
