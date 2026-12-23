import { balanceInCents } from '../../src/api/accounts';
import { getTransaction, createTransaction } from '../../src/api/transactions';
import type { SingleResponse, TransactionAttributes } from '../../src/api/types';
import {
  ownJournalCount,
  transactionDeletionState,
  unbalancedJournals,
} from '../../src/db/queries';
import { test, expect } from '../../src/fixtures/db-e2e.fixtures';
import { DeleteTransactionPage } from '../../src/pages/delete-transaction.page';
import { NewTransactionPage } from '../../src/pages/new-transaction.page';

test.describe(
  'End to end: UI, API and database agree',
  { tag: ['@regression'], lock: 'ui-browser-exclusive' },
  () => {
    test('TC-TRX-15 Withdrawal created in the UI matches API and database', async ({
      page,
      api,
      data,
      db,
    }) => {
      // Arrange
      const source = await data.accountWithBalance('source', '100');
      const description = data.name('e2e-withdrawal');
      const newTransaction = new NewTransactionPage(page);
      await newTransaction.goto('withdrawal');

      // Act
      await newTransaction.fillDescription(description);
      await newTransaction.pickSourceAccount(source.name);
      await newTransaction.typeDestinationAccount(data.name('shop'));
      await newTransaction.fillAmount('30.25');
      const { status, id } = await newTransaction.submitAndGetId();

      // Assert: the API sees the same amount and description
      expect(status).toBe(200);
      const apiBody = (await (
        await getTransaction(api, id)
      ).json()) as SingleResponse<TransactionAttributes>;
      expect(apiBody.data.attributes.transactions[0].description).toBe(description);
      expect(apiBody.data.attributes.transactions[0].amount).toBe('30.250000000000');
      expect(await balanceInCents(api, source.id)).toBe(6975);

      // Assert: the database agrees too — both sides of this journal sum to zero. The row from a form
      // submit can lag the response by a moment (it is written in the same request, but read here
      // from a separate, read-only connection), so this retries instead of asserting once.
      await expect(async () => {
        // the guard first: "no unbalanced journal" also holds while the journal has not been
        // written yet, so the journal must exist (exactly once) before its balance means anything
        expect(await ownJournalCount(db, data.prefix)).toBe(1);
        const unbalanced = await unbalancedJournals(db, data.prefix);
        expect(unbalanced).toEqual([]);
      }).toPass({ timeout: 10_000 });
    });

    test('TC-TRF-08 Transfer created in the UI matches API and database', async ({
      page,
      api,
      data,
      db,
    }) => {
      // Arrange
      const source = await data.accountWithBalance('source', '100');
      const destination = await data.accountWithBalance('destination', '0');
      const description = data.name('e2e-transfer');
      const newTransaction = new NewTransactionPage(page);
      await newTransaction.goto('transfer');

      // Act
      await newTransaction.fillDescription(description);
      await newTransaction.pickSourceAccount(source.name);
      await newTransaction.pickDestinationAccount(destination.name);
      await newTransaction.fillAmount('20');
      const { status } = await newTransaction.submitAndGetId();

      // Assert: both balances through the API
      expect(status).toBe(200);
      expect(await balanceInCents(api, source.id)).toBe(8000);
      expect(await balanceInCents(api, destination.id)).toBe(2000);

      // Assert: the database agrees — both sides of this journal sum to zero (see TC-TRX-15 for why
      // this retries instead of asserting once)
      await expect(async () => {
        // the guard first: "no unbalanced journal" also holds while the journal has not been
        // written yet, so the journal must exist (exactly once) before its balance means anything
        expect(await ownJournalCount(db, data.prefix)).toBe(1);
        const unbalanced = await unbalancedJournals(db, data.prefix);
        expect(unbalanced).toEqual([]);
      }).toPass({ timeout: 10_000 });
    });

    test('TC-TRX-17 Transaction deleted in the UI disappears from the API and the database', async ({
      page,
      api,
      data,
      db,
    }) => {
      // Arrange: a withdrawal created over the API, so this test only exercises the delete flow
      const source = await data.accountWithBalance('source', '50');
      const transactionId = await createTransaction(api, data.withdrawal(source, '5'));
      const deletePage = new DeleteTransactionPage(page);
      await deletePage.goto(transactionId);

      // Act
      const status = await deletePage.deletePermanently();

      // Assert: gone through the API
      expect(status).toBe(302);
      expect((await getTransaction(api, transactionId)).status()).toBe(404);
      // the withdrawal is undone: the account is back to its opening balance
      expect(await balanceInCents(api, source.id)).toBe(5000);

      // Assert: soft-deleted in the database too, on both the journal and its transaction rows (see
      // TC-TRX-15 for why this retries instead of asserting once)
      await expect(async () => {
        const rows = await transactionDeletionState(db, transactionId);
        expect(rows.length, 'no rows found for this transaction').toBeGreaterThan(0);
        for (const row of rows) {
          expect(row.journalDeletedAt).not.toBeNull();
          expect(row.transactionDeletedAt).not.toBeNull();
        }
      }).toPass({ timeout: 10_000 });
    });
  },
);
