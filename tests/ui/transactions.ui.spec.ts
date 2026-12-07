import { balanceInCents } from '../../src/api/accounts';
import { successBody } from '../../src/api/responses';
import type { ListResponse, TransactionAttributes } from '../../src/api/types';
import { test, expect } from '../../src/fixtures/data.fixtures';
import { NewTransactionPage } from '../../src/pages/new-transaction.page';

test.describe('Transactions', { tag: ['@regression'], lock: 'ui-browser-exclusive' }, () => {
  test('TC-TRX-16 Withdrawal created in the UI decreases the source balance', async ({
    page,
    api,
    data,
  }) => {
    // Arrange
    const source = await data.accountWithBalance('source', '100');
    const description = data.name('withdrawal');
    const newTransaction = new NewTransactionPage(page);
    await newTransaction.goto('withdrawal');

    // Act
    await newTransaction.fillDescription(description);
    await newTransaction.pickSourceAccount(source.name);
    await newTransaction.typeDestinationAccount(data.name('shop'));
    await newTransaction.fillAmount('30.25');
    const status = await newTransaction.submit();

    // Assert: success through the API, not the page's own flash message (session.fixtures.ts)
    expect(status).toBe(200);
    expect(await balanceInCents(api, source.id)).toBe(6975);
  });

  test('TC-TRX-13 Negative amount typed in the withdrawal form', async ({ page, api, data }) => {
    // Arrange: the amount field strips a leading "-" itself while typing (F-010, OQ-10) — a
    // deliberate field behaviour, confirmed in the application's own JS, not a bug
    const source = await data.accountWithBalance('source', '100');
    const description = data.name('negative');
    const newTransaction = new NewTransactionPage(page);
    await newTransaction.goto('withdrawal');

    // Act
    await newTransaction.fillDescription(description);
    await newTransaction.pickSourceAccount(source.name);
    await newTransaction.typeDestinationAccount(data.name('shop'));
    await newTransaction.fillAmount('-5');
    const status = await newTransaction.submit();

    // Assert: the field already strips the "-" while typing, so the transaction is saved as
    // positive with no error (F-010). Found through the search, by the transaction's own unique
    // description: not the page's own flash message or redirect URL, both subject to the same
    // cross-talk (session.fixtures.ts).
    expect(status).toBe(200);
    expect(await balanceInCents(api, source.id)).toBe(9500);
    const response = await api.get('/api/v1/search/transactions', {
      params: { query: `description_is:${description}`, limit: 10 },
    });
    const body = await successBody<ListResponse<TransactionAttributes>>(response);
    expect(body.data, `no transaction found with description "${description}"`).toHaveLength(1);
    const [split] = body.data[0].attributes.transactions;
    data.deleteLater(`/api/v1/transactions/${body.data[0].id}`);
    expect(split.amount).toBe('5.000000000000');
  });
});
