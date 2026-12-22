// Registration rules, tested with a one-off user C (never with A or B). The owner opens the
// registration only for the length of the test, as in TC-SEC-04, and closes it again in "finally"
// (the userC fixture closes it once more and deletes the user, also when the test fails).
import { randomBytes } from 'node:crypto';
import { setRegistrationClosed } from '../../../src/api/configuration';
import { findUserByEmail } from '../../../src/api/users';
import { newGuestContext } from '../../../src/data/one-off-user';
import { clearApplicationCache } from '../../../src/docker';
import { expect, test } from '../../../src/fixtures/lifecycle.fixtures';
import { RegisterPage } from '../../../src/pages/register.page';

test.beforeEach(async () => {
  await clearApplicationCache();
});

/** A password of exactly this many characters. */
function passwordOfLength(length: number): string {
  return randomBytes(length).toString('base64url').slice(0, length);
}

test.describe('Registration', { tag: ['@regression', '@security'] }, () => {
  test('TC-AUTH-08 Registration rejects a password shorter than 16 characters', async ({
    browser,
    baseURL,
    api,
    userC,
  }) => {
    // Arrange
    const context = await newGuestContext(browser, baseURL);
    const page = await context.newPage();
    const register = new RegisterPage(page);
    await setRegistrationClosed(api, false);
    try {
      await register.goto();
      const token = await register.csrfToken();

      // Act + Assert: the form itself refuses a password of 8 characters
      await register.fillForm(userC.email, passwordOfLength(8));
      await register.submit();
      await expect(page).toHaveURL(/\/register$/);
      expect(
        await register
          .passwordField()
          .evaluate((field) => (field as HTMLInputElement).validity.tooShort),
      ).toBe(true);
      expect(await findUserByEmail(api, userC.email), 'a user was created').toBe(undefined);

      // Act + Assert: the server refuses 15 characters too, when the browser's own check is skipped
      const tooShort = passwordOfLength(15);
      const refused = await page.request.post('/register', {
        form: {
          _token: token,
          email: userC.email,
          password: tooShort,
          password_confirmation: tooShort,
        },
        maxRedirects: 0,
      });
      expect(refused.status()).toBe(302);
      expect(refused.headers()['location']).toMatch(/\/register$/);
      expect(await findUserByEmail(api, userC.email), 'a user was created').toBe(undefined);

      // Act + Assert (positive control): exactly 16 characters are accepted
      await register.goto();
      await register.fillForm(userC.email, passwordOfLength(16));
      await register.submit();
      await expect(page).not.toHaveURL(/\/register$/);
      expect(await findUserByEmail(api, userC.email), 'the user was not created').toBeDefined();
    } finally {
      await setRegistrationClosed(api, true);
      await context.close();
    }
  });
});
