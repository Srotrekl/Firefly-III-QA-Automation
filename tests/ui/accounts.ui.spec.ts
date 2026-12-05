import { autocompleteAccounts, readAccount } from '../../src/api/accounts';
import { OPENING_DATE } from '../../src/data/test-data';
import { test, expect } from '../../src/fixtures/data.fixtures';
import { NewAccountPage } from '../../src/pages/new-account.page';

test.describe('Accounts', { tag: ['@regression'] }, () => {
  test('TC-ACC-13 Asset account with an opening balance can be created in the UI', async ({
    page,
    api,
    data,
  }) => {
    // Arrange
    const newAccount = new NewAccountPage(page);
    const name = data.name('new-account');
    await newAccount.goto();

    // Act
    await newAccount.fillName(name);
    await newAccount.fillOpeningBalance('100', OPENING_DATE);
    const status = await newAccount.submit();

    // Assert: success through the API, not the page's own flash message (session.fixtures.ts)
    expect(status).toBe(302);
    const [found] = await autocompleteAccounts(api, name);
    expect(found, `account "${name}" was not created`).toBeTruthy();
    const account = await readAccount(api, found.id);
    expect(account.current_balance).toBe('100.00');
  });
});
