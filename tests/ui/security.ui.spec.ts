// Data isolation in the UI (REQ-SEC-01), the same requirement the API tests in
// tests/api/security-*.api.spec.ts cover for the API. "page" is logged in as user A, who owns the
// data; "pageB" (src/fixtures/ui.fixtures.ts) is a second browser context logged in as user B.
import { isRegistrationClosed, setRegistrationClosed } from '../../src/api/configuration';
import { TokenManager } from '../../src/api/tokens';
import { env } from '../../src/env';
import { test, expect } from '../../src/fixtures/ui.fixtures';
import { AccountDetailPage } from '../../src/pages/account-detail.page';
import { AccountsListPage } from '../../src/pages/accounts-list.page';
import { ForgotPasswordPage } from '../../src/pages/forgot-password.page';
import { LoginPage } from '../../src/pages/login.page';
import { RegisterPage } from '../../src/pages/register.page';

test.describe(
  'Data isolation',
  { tag: ['@regression', '@security'], lock: 'ui-browser-exclusive' },
  () => {
    test("TC-SEC-29 Another user's account list in the UI contains none of my data", async ({
      page,
      pageB,
      data,
      dataB,
    }) => {
      // Arrange: B owns an account too, so that B's own list has something to show
      const account = await data.assetAccount('mine');
      const accountOfB = await dataB.assetAccount('theirs');
      const ownList = new AccountsListPage(page);
      const otherList = new AccountsListPage(pageB);

      // Act
      await ownList.goto();
      await otherList.goto();

      // Assert: positive controls first. Both users see their own account on their own list, so B
      // is really signed in (a signed-out B would see a login page, which lacks every account) and
      // a missing link does not just mean a wrong address
      await expect(ownList.accountLink(account.name)).toBeVisible();
      await expect(otherList.accountLink(accountOfB.name)).toBeVisible();
      await expect(otherList.accountLink(account.name)).toHaveCount(0);
    });

    test('TC-SEC-30 Direct URL to my account shows "not found" to another user', async ({
      page,
      pageB,
      data,
    }) => {
      // Arrange
      const account = await data.assetAccount('mine');
      const ownDetail = new AccountDetailPage(page);
      const otherDetail = new AccountDetailPage(pageB);

      // Act
      await ownDetail.goto(account.id);
      await otherDetail.goto(account.id);

      // Assert: a positive control first. The owner sees the account itself (its name on the page),
      // so "no 404 heading" is not just an empty or wrong page
      await expect(ownDetail.notFoundHeading()).toHaveCount(0);
      await expect(page.getByText(account.name).first()).toBeVisible();
      await expect(otherDetail.notFoundHeading()).toBeVisible();
      await expect(pageB.getByText(account.name)).toHaveCount(0);
    });
  },
);

test.describe(
  'Registration and guest pages',
  { tag: ['@regression', '@security'], lock: 'ui-browser-exclusive' },
  () => {
    // registration is closed by default (TC-SEC-03); these tests need a guest session, not the
    // project's own logged-in storageState
    test.use({ storageState: { cookies: [], origins: [] } });

    test('TC-SEC-03 Registration is closed after the first user', async ({ page, api }) => {
      // Arrange: a first user exists (the setup created A and B), and the owner's setting says closed
      expect(await isRegistrationClosed(api), 'registration is open').toBe(true);
      const register = new RegisterPage(page);

      // Act: a visitor opens the registration page
      await register.goto();

      // Assert: a message instead of a form
      await register.expectClosed();
      await expect(register.form()).toHaveCount(0);
    });

    test('TC-SEC-04 Owner can enable registration @exclusive', async ({ page, api }) => {
      // Arrange
      const register = new RegisterPage(page);
      expect(await isRegistrationClosed(api), 'registration was already open').toBe(true);

      // Act + Assert: closed by default
      await register.goto();
      await register.expectClosed();

      // Act: the owner opens it
      await setRegistrationClosed(api, false);
      try {
        await register.goto();

        // Assert
        await register.expectFormVisible();
      } finally {
        await setRegistrationClosed(api, true);
      }

      // Assert: closed again afterwards
      await register.goto();
      await register.expectClosed();
    });

    test('TC-SEC-05 Password reset does not reveal whether an account exists', async ({ page }) => {
      // Arrange
      const forgotPassword = new ForgotPasswordPage(page);

      // Act: an e-mail that belongs to no account
      await forgotPassword.goto();
      await forgotPassword.requestReset('qa-sec-05-no-such-account@example.invalid');
      const responseForUnknownEmail = await forgotPassword.response().textContent();

      // Act: an e-mail that does belong to an account
      await forgotPassword.goto();
      await forgotPassword.requestReset(env.users.a.email);

      // Assert: the exact same response both times
      await expect(forgotPassword.response()).toHaveText(responseForUnknownEmail ?? '');
    });

    test('TC-SEC-06 Guest pages show no personal data', async ({ page, data }) => {
      // Arrange: a distinctive account, so it would stand out if a guest page leaked it
      const account = await data.accountWithBalance('guest-leak-check', '12345');
      const login = new LoginPage(page);
      const forgotPassword = new ForgotPasswordPage(page);

      // Act + Assert: the login page
      await login.goto();
      await expect(page.getByText(env.users.a.email)).toHaveCount(0);
      await expect(page.getByText(account.name)).toHaveCount(0);
      await expect(page.getByText('12345')).toHaveCount(0);

      // Act + Assert: the password-reset page
      await forgotPassword.goto();
      await expect(page.getByText(env.users.a.email)).toHaveCount(0);
      await expect(page.getByText(account.name)).toHaveCount(0);
      await expect(page.getByText('12345')).toHaveCount(0);
    });
  },
);

test.describe('CSRF', { tag: ['@regression', '@security'], lock: 'ui-browser-exclusive' }, () => {
  test('TC-SEC-07 Form request without a CSRF token is rejected (closes OQ-14)', async ({
    page,
    data,
  }, testInfo) => {
    // Arrange: page.request shares this browser context's cookies, so every request below carries a
    // valid, logged-in session. The profile page does not contain the token list: the page loads it
    // separately from GET /oauth/personal-access-tokens, so that is where the result is checked.
    await page.goto('/');
    const tokens = await TokenManager.open(page.request);
    const rejectedName = data.name('sec-07-rejected');
    const controlName = data.name('sec-07-control');
    const created: string[] = [];

    try {
      // Assert (positive control): the very same request with the CSRF token is accepted and shows
      // up in the list, so an absent name below means "refused", not "list not working"
      const control = await tokens.create(controlName);
      created.push(control.id);
      expect((await tokens.list()).map((token) => token.name)).toContain(controlName);

      // Act: the same request, without a "_token" field or "X-CSRF-TOKEN" header
      const response = await page.request.post('/oauth/personal-access-tokens', {
        data: { name: rejectedName },
        headers: { Accept: 'application/json' },
      });

      // Assert: refused. The security property is "not accepted", not the exact status code.
      // F-013: Firefly III answers 500 "CSRF token mismatch" instead of a clean 419/422; recorded as
      // an annotation, not a hard assert, so this test does not pin a known-bad status as "correct".
      expect(response.ok()).toBe(false);
      testInfo.annotations.push({
        type: 'finding',
        description: `F-013: status was ${response.status()} (expected a clean 419/422), see docs/FINDINGS.md`,
      });

      // Assert: no token was created, checked on the real token list
      const names = (await tokens.list()).map((token) => token.name);
      expect(names).not.toContain(rejectedName);
    } finally {
      // clean up whatever exists, including a token that a broken CSRF check would have let through
      const leftovers = (await tokens.list()).filter((token) =>
        [rejectedName, controlName].includes(token.name),
      );
      created.push(...leftovers.map((token) => token.id));
      for (const id of new Set(created)) {
        await tokens.revoke(id);
      }
    }
    expect((await tokens.list()).map((token) => token.name)).not.toContain(controlName);
  });
});
