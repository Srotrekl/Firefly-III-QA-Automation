import { balanceInCents } from '../../src/api/accounts';
import {
  enableCurrency,
  postBudget,
  postBudgetLimit,
  spentInCents,
  type Period,
} from '../../src/api/budgets';
import { listResources } from '../../src/api/resources';
import { expectValidationError, successBody } from '../../src/api/responses';
import { createTransaction, deleteTransaction, postTransaction } from '../../src/api/transactions';
import type { SingleResponse, TransactionAttributes } from '../../src/api/types';
import { monthOfToday } from '../../src/data/dates';
import { expect, test } from '../../src/fixtures/data.fixtures';

/** A month in the past, so that the tests do not depend on today's date. */
const MARCH: Period = { start: '2025-03-01', end: '2025-03-31' };
const IN_MARCH = '2025-03-10';
const AFTER_MARCH = '2025-04-15';

test.describe('Budgets API', { tag: '@regression' }, () => {
  test('TC-BUD-01 Budget without a name is rejected', async ({ api, data }) => {
    // Act
    const response = await postBudget(api);
    await data.deleteLaterIfCreated(response, '/api/v1/budgets');

    // Assert
    await expectValidationError(response, 'name');
  });

  test('TC-BUD-02 Duplicate budget name is rejected', async ({ api, data }) => {
    // Arrange
    await data.budget('groceries');

    // Act
    const response = await postBudget(api, data.name('groceries'));
    await data.deleteLaterIfCreated(response, '/api/v1/budgets');

    // Assert
    await expectValidationError(response, 'name');
  });

  for (const { label, amount } of [
    { label: 'zero', amount: '0' },
    { label: 'negative', amount: '-1' },
  ]) {
    test(`TC-BUD-03 Budget limit of zero or less is rejected: ${label}`, async ({ api, data }) => {
      // Arrange
      const budgetId = await data.budget('groceries');

      // Act
      const response = await postBudgetLimit(api, budgetId, MARCH, amount);

      // Assert
      await expectValidationError(response, 'amount');
      expect(await listResources(api, `/api/v1/budgets/${budgetId}/limits`)).toEqual([]);
    });
  }

  test('TC-BUD-04 Positive budget limit can be set', async ({ api, data }) => {
    // Arrange
    const budgetId = await data.budget('groceries');

    // Act
    const response = await postBudgetLimit(api, budgetId, monthOfToday(), '100');

    // Assert
    expect(response.status()).toBe(200);
    expect(await listResources(api, `/api/v1/budgets/${budgetId}/limits`)).toHaveLength(1);
  });

  test('TC-BUD-05 Withdrawal in the period increases spent', async ({ api, data }) => {
    // Arrange
    const account = await data.accountWithBalance('A');
    const budgetId = await data.budget('groceries');
    await successBody(await postBudgetLimit(api, budgetId, MARCH, '100'));

    // Act
    await createTransaction(
      api,
      data.withdrawal(account, '25', { date: IN_MARCH, budget_id: budgetId }),
    );

    // Assert
    expect(await spentInCents(api, budgetId, MARCH)).toEqual({ EUR: -2500 });
  });

  test('TC-BUD-06 Withdrawal outside the period does not change spent', async ({ api, data }) => {
    // Arrange: one withdrawal inside the period, so that "no change" is not just "nothing"
    const account = await data.accountWithBalance('A');
    const budgetId = await data.budget('groceries');
    await successBody(await postBudgetLimit(api, budgetId, MARCH, '100'));
    const spend = (amount: string, date: string) =>
      createTransaction(api, data.withdrawal(account, amount, { date, budget_id: budgetId }));
    await spend('10', IN_MARCH);

    // Act
    await spend('25', AFTER_MARCH);

    // Assert
    expect(await spentInCents(api, budgetId, MARCH)).toEqual({ EUR: -1000 });
  });

  test('TC-BUD-07 Deposit is not assigned to a budget', async ({ api, data }) => {
    // Arrange
    const account = await data.accountWithBalance('A');
    const budgetId = await data.budget('groceries');
    await createTransaction(
      api,
      data.withdrawal(account, '10', { date: IN_MARCH, budget_id: budgetId }),
    );

    // Act
    const response = await postTransaction(api, [
      { ...data.deposit(account, '25'), date: IN_MARCH, budget_id: budgetId },
    ]);

    // Assert
    const body = await successBody<SingleResponse<TransactionAttributes>>(response);
    expect(body.data.attributes.transactions[0].budget_id).toBeNull();
    expect(await spentInCents(api, budgetId, MARCH)).toEqual({ EUR: -1000 });
  });

  test('TC-BUD-08 Overspending withdrawal is saved', async ({ api, data }) => {
    // Arrange
    const account = await data.accountWithBalance('A', '1000');
    const budgetId = await data.budget('groceries');
    await successBody(await postBudgetLimit(api, budgetId, MARCH, '100'));

    // Act
    const response = await postTransaction(api, [
      data.withdrawal(account, '200', { date: IN_MARCH, budget_id: budgetId }),
    ]);

    // Assert
    expect(response.status()).toBe(200);
    expect(await spentInCents(api, budgetId, MARCH)).toEqual({ EUR: -20000 });
    expect(await balanceInCents(api, account.id)).toBe(80000);
  });

  test('TC-BUD-09 Deleting a withdrawal lowers spent', async ({ api, data }) => {
    // Arrange
    const account = await data.accountWithBalance('A');
    const budgetId = await data.budget('groceries');
    const spend = (amount: string) =>
      createTransaction(
        api,
        data.withdrawal(account, amount, { date: IN_MARCH, budget_id: budgetId }),
      );
    const toDelete = await spend('25');
    await spend('10');

    // Act
    const response = await deleteTransaction(api, toDelete);

    // Assert
    expect(response.status()).toBe(204);
    expect(await spentInCents(api, budgetId, MARCH)).toEqual({ EUR: -1000 });
  });

  test('TC-BUD-10 Foreign amount is not counted in the budget', async ({ api, data }) => {
    // Arrange: a budget in US dollars; the currency stays enabled after the test
    expect((await enableCurrency(api, 'USD')).status()).toBe(200);
    const account = await data.accountWithBalance('A');
    const budgetId = await data.budget('travel');
    await successBody(await postBudgetLimit(api, budgetId, MARCH, '100', 'USD'));

    // Act: paid 20 EUR, noted as 22 USD
    const response = await postTransaction(api, [
      data.withdrawal(account, '20', {
        date: IN_MARCH,
        budget_id: budgetId,
        foreign_amount: '22',
        foreign_currency_code: 'USD',
      }),
    ]);

    // Assert: the dollar amount is saved, but only the euro amount is counted
    const body = await successBody<SingleResponse<TransactionAttributes>>(response);
    expect(body.data.attributes.transactions[0].foreign_currency_code).toBe('USD');
    expect(await spentInCents(api, budgetId, MARCH)).toEqual({ EUR: -2000 });
  });
});
