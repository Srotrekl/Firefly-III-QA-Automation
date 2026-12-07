// The one login scenario that cannot trigger the throttle (finding F-011): a single successful
// sign-in. Scenarios with a wrong password live in tests/ui/throttle/ instead (TC-AUTH-03, TC-AUTH-07).
import { test } from '@playwright/test';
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
});
