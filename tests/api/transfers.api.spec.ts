import { balanceInCents, createAccount } from '../../src/api/accounts';
import { expectValidationError } from '../../src/api/responses';
import {
  createTransaction,
  deleteTransaction,
  postTransaction,
  putTransaction,
} from '../../src/api/transactions';
import { NOT_POSITIVE_AMOUNTS } from '../../src/data/invalid-amounts';
import { expect, test } from '../../src/fixtures/data.fixtures';

test.describe('Transfers API', { tag: '@regression' }, () => {
  test('TC-TRF-01 Transfer moves the same amount between two accounts', async ({ api, data }) => {
    // Arrange
    const from = await data.accountWithBalance('A');
    const to = await data.assetAccount('B');

    // Act
    await createTransaction(api, data.transfer(from, to, '20'));

    // Assert
    expect(await balanceInCents(api, from.id)).toBe(8000);
    expect(await balanceInCents(api, to.id)).toBe(2000);
  });

  test('TC-TRF-02 Transfer to an expense account is rejected', async ({ api, data }) => {
    // Arrange
    const from = await data.accountWithBalance('A');
    const shop = await createAccount(api, { name: data.name('shop'), type: 'expense' });

    // Act
    const response = await postTransaction(api, [data.transfer(from, shop, '20')]);

    // Assert
    await expectValidationError(response, 'transactions.0.destination_id');
    expect(await balanceInCents(api, from.id)).toBe(10000);
  });

  for (const { label, amount } of NOT_POSITIVE_AMOUNTS) {
    test(`TC-TRF-03 Transfer with zero or negative amount is rejected: ${label}`, async ({
      api,
      data,
    }) => {
      // Arrange
      const from = await data.accountWithBalance('A');
      const to = await data.assetAccount('B');

      // Act
      const response = await postTransaction(api, [data.transfer(from, to, amount)]);

      // Assert
      await expectValidationError(response, 'transactions.0.amount');
      expect(await balanceInCents(api, from.id)).toBe(10000);
      expect(await balanceInCents(api, to.id)).toBe(0);
    });
  }

  test('TC-TRF-04 Transfer to the same account is rejected', async ({ api, data }) => {
    // Arrange
    const account = await data.accountWithBalance('A');

    // Act
    const response = await postTransaction(api, [data.transfer(account, account, '20')]);

    // Assert
    await expectValidationError(response, 'transactions.0.destination_id');
    expect(await balanceInCents(api, account.id)).toBe(10000);
  });

  test('TC-TRF-05 Editing a transfer recalculates both balances', async ({ api, data }) => {
    // Arrange
    const from = await data.accountWithBalance('A');
    const to = await data.assetAccount('B');
    const id = await createTransaction(api, data.transfer(from, to, '20'));

    // Act
    const response = await putTransaction(api, id, { amount: '50' });

    // Assert
    expect(response.status()).toBe(200);
    expect(await balanceInCents(api, from.id)).toBe(5000);
    expect(await balanceInCents(api, to.id)).toBe(5000);
  });

  test('TC-TRF-06 Deleting a transfer restores both balances', async ({ api, data }) => {
    // Arrange
    const from = await data.accountWithBalance('A');
    const to = await data.assetAccount('B');
    const id = await createTransaction(api, data.transfer(from, to, '20'));

    // Act
    const response = await deleteTransaction(api, id);

    // Assert
    expect(response.status()).toBe(204);
    expect(await balanceInCents(api, from.id)).toBe(10000);
    expect(await balanceInCents(api, to.id)).toBe(0);
  });

  // the first part is always A -> C, the second part differs in one account
  const secondParts = [
    { differs: 'source', from: 'second', to: 'third' },
    { differs: 'destination', from: 'first', to: 'second' },
  ] as const;

  for (const { differs, from, to } of secondParts) {
    test(`TC-TRF-07 Split transfer with different accounts is rejected: ${differs}`, async ({
      api,
      data,
    }) => {
      // Arrange
      const first = await data.accountWithBalance('A');
      const second = await data.accountWithBalance('B');
      const third = await data.assetAccount('C');
      const accounts = { first, second, third };
      const splits = [
        data.transfer(first, third, '1'),
        data.transfer(accounts[from], accounts[to], '2'),
      ];

      // Act
      const response = await postTransaction(api, splits, data.name('split'));

      // Assert
      await expectValidationError(response, `transactions.0.${differs}_id`);
      expect(await balanceInCents(api, first.id)).toBe(10000);
      expect(await balanceInCents(api, second.id)).toBe(10000);
      expect(await balanceInCents(api, third.id)).toBe(0);
    });
  }
});
