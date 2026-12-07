import { balanceInCents } from '../../src/api/accounts';
import { test, expect } from '../../src/fixtures/data.fixtures';
import { NewTransactionPage } from '../../src/pages/new-transaction.page';

test.describe('Transfers', { tag: ['@regression'], lock: 'ui-browser-exclusive' }, () => {
  test('TC-TRF-09 Transfer created in the UI moves the amount between two accounts', async ({
    page,
    api,
    data,
  }) => {
    // Arrange
    const source = await data.accountWithBalance('source', '100');
    const destination = await data.accountWithBalance('destination', '0');
    const description = data.name('transfer');
    const newTransaction = new NewTransactionPage(page);
    await newTransaction.goto('transfer');

    // Act
    await newTransaction.fillDescription(description);
    await newTransaction.pickSourceAccount(source.name);
    await newTransaction.pickDestinationAccount(destination.name);
    await newTransaction.fillAmount('20');
    const status = await newTransaction.submit();

    // Assert: success through the API, not the page's own flash message (session.fixtures.ts)
    expect(status).toBe(200);
    expect(await balanceInCents(api, source.id)).toBe(8000);
    expect(await balanceInCents(api, destination.id)).toBe(2000);
  });
});
