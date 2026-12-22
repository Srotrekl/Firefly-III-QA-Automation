// Signing in and out. These tests really sign in, and Firefly III's login throttle counts every
// sign-in, successful or not, per client address (F-011): so they live in their own projects
// (playwright.config.ts), run one at a time after everything else, and clear the throttle before
// each test, like tests/ui/throttle/. Anything that changes an account uses a one-off user C.
import { expect, test } from '@playwright/test';
import { newGuestContext } from '../../../src/data/one-off-user';
import { clearApplicationCache } from '../../../src/docker';
import { env } from '../../../src/env';
import { expectApplication, expectNoApplication, signOut } from '../../../src/pages/app-shell';
import { LoginPage } from '../../../src/pages/login.page';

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
});
