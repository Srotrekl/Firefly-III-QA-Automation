import { balanceInCents } from '../../src/api/accounts';
import { createTransaction } from '../../src/api/transactions';
import {
  ownJournalCount,
  ownTransactionCount,
  unbalancedJournals,
  sumOfOwnTransactions,
} from '../../src/db/queries';
import { test, expect } from '../../src/fixtures/db-data.fixtures';
import { toCents } from '../../src/money';

test.describe('Data integrity', { tag: ['@regression'] }, () => {
  test('TC-TRX-14 Every transaction is balanced in the database', async ({ api, data, db }) => {
    // Arrange: a withdrawal and a transfer, both with their own (new) accounts on at least one side
    const source = await data.accountWithBalance('source', '100');
    const destination = await data.accountWithBalance('destination', '0');
    await createTransaction(api, data.withdrawal(source, '15.75'));
    await createTransaction(api, data.transfer(source, destination, '20'));

    // Assert: the query actually found this test's own journals, not just an empty result from a
    // wrong prefix — "found nothing" and "everything balanced" must not look the same
    expect(await ownJournalCount(db, data.prefix)).toBe(2);

    // Act: both sides of every journal this test created, by its own description prefix
    const unbalanced = await unbalancedJournals(db, data.prefix);

    // Assert: no journal where the transaction rows do not sum to zero
    expect(unbalanced).toEqual([]);
  });

  test('TC-TRX-18 Account balance from the API matches the sum of its own transactions in the database', async ({
    api,
    data,
    db,
  }) => {
    // Arrange: an opening balance (itself a transaction against a hidden account, see
    // docs/phase-reports/FAZE-4.md) plus a withdrawal, so the sum is not just the opening balance
    const account = await data.accountWithBalance('own-balance', '42.50');
    await createTransaction(api, data.withdrawal(account, '17.25'));

    // Assert: the account actually has rows in the database, not just an empty result from a
    // wrong/scoped-out account id — "no rows" and "sums to the right balance" must not look the same
    expect(await ownTransactionCount(db, account.id)).toBeGreaterThan(0);

    // Act: the same balance, read two independent ways
    const apiCents = await balanceInCents(api, account.id);
    const dbTotal = await sumOfOwnTransactions(db, account.id);

    // Assert
    expect(dbTotal, 'no transactions found for this account in the database').not.toBeNull();
    expect(toCents(dbTotal as string)).toBe(apiCents);
  });
});
