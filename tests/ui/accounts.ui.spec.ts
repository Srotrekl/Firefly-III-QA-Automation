import { autocompleteAccounts, balanceInCents, readAccount } from '../../src/api/accounts';
import { createTransaction } from '../../src/api/transactions';
import { OPENING_DATE } from '../../src/data/test-data';
import { test, expect } from '../../src/fixtures/data.fixtures';
import { DeleteAccountPage } from '../../src/pages/delete-account.page';
import { NewAccountPage } from '../../src/pages/new-account.page';

test.describe('Accounts', { tag: ['@regression'], lock: 'ui-browser-exclusive' }, () => {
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

  test('TC-ACC-11 Transactions can be moved when an account is deleted', async ({
    page,
    api,
    data,
  }) => {
    // Arrange: a withdrawal on the account that will be deleted, and a second account to move it to
    const source = await data.accountWithBalance('to-delete', '50');
    const destination = await data.accountWithBalance('destination', '0');
    await createTransaction(api, data.withdrawal(source, '5'));
    const deletePage = new DeleteAccountPage(page);
    await deletePage.goto(source.id);

    // Act
    await deletePage.moveTransactionsTo(destination.name);
    const status = await deletePage.deletePermanently();

    // Assert: success through the API, not the page's own flash message (session.fixtures.ts)
    expect(status).toBe(302);
    const getDeleted = await api.get(`/api/v1/accounts/${source.id}`);
    expect(getDeleted.status()).toBe(404);
    // the moved withdrawal (-5) is the only change to an account that opened at 0
    expect(await balanceInCents(api, destination.id)).toBe(-500);
  });
});
