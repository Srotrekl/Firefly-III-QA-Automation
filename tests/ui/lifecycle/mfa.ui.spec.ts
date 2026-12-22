// Two-factor authentication, with a one-off user C. The page that switches it on shows the secret of
// the one-time codes. That secret must not end up in a log, a report or a trace: the test keeps it
// in one variable, never puts it into a message or a step name, and records no trace, screenshot or
// video. The test is tagged "security", so if it fails, nothing from test-results/ is uploaded.
import { registerOneOffUser, newGuestContext } from '../../../src/data/one-off-user';
import { clearApplicationCache } from '../../../src/docker';
import { expect, test } from '../../../src/fixtures/lifecycle.fixtures';
import { expectApplication, expectNoApplication } from '../../../src/pages/app-shell';
import { LoginPage } from '../../../src/pages/login.page';
import { MfaPage } from '../../../src/pages/mfa.page';
import { totp } from '../../../src/totp';

// top level, not inside describe(): Playwright refuses to change these inside a group
test.use({ trace: 'off', screenshot: 'off', video: 'off' });

test.beforeEach(async () => {
  await clearApplicationCache();
});

test.describe('Two-factor authentication', { tag: ['@regression', '@security'] }, () => {
  test('TC-AUTH-09 Two-factor authentication can be enabled', async ({
    browser,
    baseURL,
    api,
    userC,
  }) => {
    // Arrange: the user registers and switches two-factor authentication on with a valid code
    const registered = await registerOneOffUser(browser, api, baseURL, userC);
    const settingsPage = await registered.newPage();
    const settings = new MfaPage(settingsPage);
    await settings.startEnabling();
    const secret = await settings.readSecret();
    expect(/^[A-Z2-7]{16,}$/.test(secret), 'the page shows a secret').toBe(true);
    await settings.confirm(userC.password, totp(secret));
    // closing the session also closes the page that showed the secret
    await registered.close();

    // Act: a new session signs in with the password only
    const context = await newGuestContext(browser, baseURL);
    const page = await context.newPage();
    const login = new LoginPage(page);
    await login.goto();
    await login.signIn(userC.email, userC.password);
    const prompt = new MfaPage(page);

    // Assert: the password is not enough. The code prompt takes the place of the application.
    await prompt.expectPrompt();
    await expectNoApplication(page, '/accounts/asset');
    await prompt.expectPrompt();

    // Act + Assert: a wrong code does not open the application either
    await prompt.submitCode(totp(secret, new Date(), 10));
    await expectNoApplication(page, '/accounts/asset');
    await prompt.expectPrompt();

    // Act + Assert: the right code does. The code of the current 30-second step was already used to
    // switch the feature on and Firefly III does not accept a code twice, so the next step's code is used.
    await prompt.submitCode(totp(secret, new Date(), 1));
    await expectApplication(page, '/accounts/asset');
    await context.close();
  });
});
