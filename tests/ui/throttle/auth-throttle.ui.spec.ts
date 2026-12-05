// Login scenarios that send a wrong password through the real form. The application throttles
// repeated failed logins per client address, not per account (finding F-011): a throttled login
// answers with an HTTP 500 for every client on this computer, including the global setup. So this
// whole file runs alone, after every other project (playwright.config.ts), and clears the
// application's login throttle before each test, not just once for the file.
import { test, expect } from '@playwright/test';
import { clearApplicationCache } from '../../../src/docker';
import { LoginPage } from '../../../src/pages/login.page';
import { env } from '../../../src/env';

test.beforeEach(async () => {
  await clearApplicationCache();
});

test.describe('Login throttle', { tag: ['@regression'] }, () => {
  // no project of this file sets a storageState, but this makes it explicit and future-proof
  test.use({ storageState: { cookies: [], origins: [] } });

  test('TC-AUTH-03 Wrong password is rejected', async ({ page }) => {
    // Arrange
    const login = new LoginPage(page);
    await login.goto();

    // Act
    await login.signIn(env.users.a.email, 'not-the-real-password');

    // Assert
    await expect(page).toHaveURL('/login');
    await expect(login.errorAlert()).toContainText('These credentials do not match our records.');
  });

  test('TC-AUTH-07 Repeated failed logins are throttled', async ({ page }) => {
    // Arrange
    const login = new LoginPage(page);

    // Act: two wrong passwords are answered normally, see F-011
    for (let attempt = 0; attempt < 2; attempt++) {
      await login.goto();
      await login.signIn(env.users.a.email, `not-the-real-password-${attempt}`);
      await expect(login.errorAlert()).toContainText('These credentials do not match our records.');
    }
    await login.goto();
    await login.signIn(env.users.a.email, 'not-the-real-password-2');

    // Assert: the third one is throttled; the application answers with a server error page, not a
    // message on the login form (F-011)
    await expect(
      page.getByRole('heading', { name: 'Firefly III - 500 Internal Server Error' }),
    ).toBeVisible();
    await expect(page.getByText('Too many login attempts.')).toBeVisible();
  });

  test('TC-AUTH-10 Lockout triggers after exactly 2 failed attempts, not the configured 5', async ({
    page,
  }) => {
    // Arrange: LoginController::login() increments the login-attempt counter twice per failed
    // attempt (lines 94 and 149, see F-012), so the lockout (ThrottlesLogins::maxAttempts() = 5,
    // unchanged by the application) is reached after 2 failed attempts, not 5. The third attempt
    // uses the *correct* password, pinning that this is about the attempt count, not about a third
    // wrong password specifically.
    const login = new LoginPage(page);

    // Act
    for (let attempt = 0; attempt < 2; attempt++) {
      await login.goto();
      await login.signIn(env.users.a.email, `not-the-real-password-${attempt}`);
      await expect(login.errorAlert()).toContainText('These credentials do not match our records.');
    }
    await login.goto();
    await login.signIn(env.users.a.email, env.users.a.password);

    // Assert: even the correct password is locked out on the third attempt (F-012)
    await expect(
      page.getByRole('heading', { name: 'Firefly III - 500 Internal Server Error' }),
    ).toBeVisible();
    await expect(page.getByText('Too many login attempts.')).toBeVisible();
  });
});
