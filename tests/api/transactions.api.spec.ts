import { balanceInCents } from '../../src/api/accounts';
import { expectValidationError } from '../../src/api/responses';
import {
  createTransaction,
  deleteTransaction,
  expectRefusedOrSavedExactly,
  postTransaction,
  putTransaction,
} from '../../src/api/transactions';
import { dateFromToday } from '../../src/data/dates';
import { INVALID_WITHDRAWAL_AMOUNTS, LARGE_AMOUNTS } from '../../src/data/invalid-amounts';
import { expect, test } from '../../src/fixtures/data.fixtures';
import { shortestAmount, toCents } from '../../src/money';

test.describe('Transactions API', { tag: '@regression' }, () => {
  test('TC-TRX-01 Withdrawal decreases the source balance', async ({ api, data }) => {
    // Arrange
    const account = await data.accountWithBalance('A');

    // Act
    await createTransaction(api, data.withdrawal(account, '30.25'));

    // Assert
    expect(await balanceInCents(api, account.id)).toBe(6975);
  });

  test('TC-TRX-02 Deposit increases the destination balance', async ({ api, data }) => {
    // Arrange
    const account = await data.accountWithBalance('A');

    // Act
    await createTransaction(api, data.deposit(account, '10'));

    // Assert
    expect(await balanceInCents(api, account.id)).toBe(11000);
  });

  for (const { label, amount } of INVALID_WITHDRAWAL_AMOUNTS) {
    test(`TC-TRX-03 Invalid withdrawal amount is rejected: ${label}`, async ({ api, data }) => {
      // Arrange
      const account = await data.accountWithBalance('A');

      // Act
      const response = await postTransaction(api, [data.withdrawal(account, amount)]);

      // Assert
      await expectValidationError(response, 'transactions.0.amount');
      expect(await balanceInCents(api, account.id)).toBe(10000);
    });
  }

  test('TC-TRX-04 Withdrawal without a description is rejected', async ({ api, data }) => {
    // Arrange
    const account = await data.accountWithBalance('A');

    // Act
    const response = await postTransaction(api, [
      data.withdrawal(account, '1', { description: '' }),
    ]);

    // Assert
    await expectValidationError(response, 'transactions.0.description');
  });

  test('TC-TRX-05 Withdrawal without a date is rejected', async ({ api, data }) => {
    // Arrange
    const account = await data.accountWithBalance('A');

    // Act
    const response = await postTransaction(api, [data.withdrawal(account, '1', { date: '' })]);

    // Assert
    await expectValidationError(response, 'transactions.0.date');
  });

  test('TC-TRX-06 Smallest amount 0.01 changes the balance exactly', async ({ api, data }) => {
    // Arrange
    const account = await data.accountWithBalance('A');

    // Act
    await createTransaction(api, data.withdrawal(account, '0.01'));

    // Assert
    expect(await balanceInCents(api, account.id)).toBe(9999);
  });

  test('TC-TRX-07 Editing the amount recalculates the balance', async ({ api, data }) => {
    // Arrange
    const account = await data.accountWithBalance('A');
    const id = await createTransaction(api, data.withdrawal(account, '30.25'));

    // Act
    const response = await putTransaction(api, id, { amount: '40' });

    // Assert
    expect(response.status()).toBe(200);
    expect(await balanceInCents(api, account.id)).toBe(6000);
  });

  test('TC-TRX-08 Deleting a withdrawal restores the balance', async ({ api, data }) => {
    // Arrange
    const account = await data.accountWithBalance('A');
    const id = await createTransaction(api, data.withdrawal(account, '30.25'));

    // Act
    const response = await deleteTransaction(api, id);

    // Assert
    expect(response.status()).toBe(204);
    expect(await balanceInCents(api, account.id)).toBe(10000);
  });

  test('TC-TRX-09 Future withdrawal does not change the current balance', async ({ api, data }) => {
    // Arrange
    const account = await data.accountWithBalance('A');
    const inSixMonths = dateFromToday(182);

    // Act: createTransaction fails the test if the transaction is not saved
    await createTransaction(api, data.withdrawal(account, '30.25', { date: inSixMonths }));

    // Assert
    expect(await balanceInCents(api, account.id)).toBe(10000);
  });

  test('TC-TRX-10 Split withdrawal with two source accounts is rejected', async ({ api, data }) => {
    // Arrange
    const first = await data.accountWithBalance('A');
    const second = await data.accountWithBalance('B');
    const splits = [data.withdrawal(first, '1'), data.withdrawal(second, '2')];

    // Act
    const response = await postTransaction(api, splits, data.name('split'));

    // Assert
    await expectValidationError(response, 'transactions.0.source_id');
    expect(await balanceInCents(api, first.id)).toBe(10000);
    expect(await balanceInCents(api, second.id)).toBe(10000);
  });

  test('TC-TRX-11 Amount below one cent is refused or saved exactly', async ({ api, data }) => {
    // Arrange
    const account = await data.accountWithBalance('A');
    const saved: boolean[] = [];

    // Act: ten times a tenth of a cent
    for (let attempt = 0; attempt < 10; attempt++) {
      const response = await postTransaction(api, [data.withdrawal(account, '0.001')]);
      saved.push(await expectRefusedOrSavedExactly(api, response, '0.001', shortestAmount));
    }

    // Assert: the application behaves the same way every time ...
    expect(new Set(saved).size).toBe(1);
    // ... and the balance fits: ten saved withdrawals take exactly one cent, refused ones nothing
    const centsTaken = saved.filter(Boolean).length / 10;
    expect(await balanceInCents(api, account.id)).toBe(10000 - centsTaken);
  });

  for (const amount of LARGE_AMOUNTS) {
    test(`TC-TRX-12 Very large amount is refused or saved exactly: ${amount}`, async ({
      api,
      data,
    }) => {
      // Arrange
      const account = await data.accountWithBalance('A');

      // Act
      const response = await postTransaction(api, [data.withdrawal(account, amount)]);

      // Assert
      await expectRefusedOrSavedExactly(api, response, amount, toCents);
    });
  }
});
