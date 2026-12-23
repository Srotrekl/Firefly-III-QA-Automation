// Finding transactions again: account history and search. Every search is limited to the data
// of the test with "description_starts:<prefix>". TC-HIS-11 pins down the boundary values of the
// search filters as they behave today (finding F-014, question OQ-06).
import type { APIRequestContext } from '@playwright/test';
import type { Account } from '../../src/api/accounts';
import { descriptions, getAccountHistory, searchDescriptions } from '../../src/api/history';
import { expectValidationError } from '../../src/api/responses';
import { createTransaction, type NewSplit } from '../../src/api/transactions';
import type { TestData } from '../../src/data/test-data';
import { expect, test } from '../../src/fixtures/data.fixtures';

/** A withdrawal whose description ends with the label. */
function spend(
  api: APIRequestContext,
  data: TestData,
  account: Account,
  label: string,
  changes: Partial<NewSplit> & { amount?: string } = {},
): Promise<string> {
  return createTransaction(api, {
    ...data.withdrawal(account, '1', { description: data.name(label), date: '2025-03-10' }),
    ...changes,
  });
}

/** Searches among the transactions of this test only. */
function search(api: APIRequestContext, data: TestData, query: string): Promise<string[]> {
  return searchDescriptions(api, `description_starts:${data.prefix} ${query}`);
}

/** The full descriptions, sorted the same way as the answers. */
function named(data: TestData, ...labels: string[]): string[] {
  return labels.map((label) => data.name(label)).sort();
}

test.describe('History and search API', { tag: '@regression' }, () => {
  test('TC-HIS-01 Account history includes the first and last day of the period', async ({
    api,
    data,
  }) => {
    // Arrange: the times carry the offset of Europe/Prague, summer time starts within the month
    const account = await data.accountWithBalance('A');
    const dates = {
      'day-before': '2025-02-28T23:59:00+01:00',
      'first-day': '2025-03-01T00:00:00+01:00',
      'last-day': '2025-03-31T23:59:00+02:00',
      'day-after': '2025-04-01T00:00:00+02:00',
    };
    for (const [label, date] of Object.entries(dates)) {
      await spend(api, data, account, label, { date });
    }

    // Act
    const response = await getAccountHistory(api, account.id, {
      start: '2025-03-01',
      end: '2025-03-31',
    });

    // Assert
    expect(await descriptions(response)).toEqual(named(data, 'first-day', 'last-day'));
  });

  test('TC-HIS-02 Period ending before it starts is rejected', async ({ api, data }) => {
    // Arrange
    const account = await data.accountWithBalance('A');

    // Act
    const response = await getAccountHistory(api, account.id, {
      start: '2025-03-31',
      end: '2025-03-01',
    });

    // Assert
    await expectValidationError(response, 'end');
  });

  test('TC-HIS-03 Search finds a transaction by its description', async ({ api, data }) => {
    // Arrange
    const account = await data.accountWithBalance('A');
    await spend(api, data, account, 'coffee');
    await spend(api, data, account, 'bakery');

    // Act: plain text, without any search operator
    const found = await searchDescriptions(api, data.name('coffee'));

    // Assert
    expect(found).toEqual(named(data, 'coffee'));
  });

  test('TC-HIS-04 date_on returns only that day', async ({ api, data }) => {
    // Arrange
    const account = await data.accountWithBalance('A');
    await spend(api, data, account, 'earlier', { date: '2025-03-09' });
    await spend(api, data, account, 'that-day', { date: '2025-03-10' });
    await spend(api, data, account, 'later', { date: '2025-03-11' });

    // Act
    const found = await search(api, data, 'date_on:2025-03-10');

    // Assert
    expect(found).toEqual(named(data, 'that-day'));
  });

  test('TC-HIS-05 date_after and date_before select a range', async ({ api, data }) => {
    // Arrange: clearly inside and outside, nothing on a boundary
    const account = await data.accountWithBalance('A');
    await spend(api, data, account, 'before-range', { date: '2025-03-05' });
    await spend(api, data, account, 'inside-range', { date: '2025-03-15' });
    await spend(api, data, account, 'after-range', { date: '2025-03-25' });

    // Act
    const found = await search(api, data, 'date_after:2025-03-10 date_before:2025-03-20');

    // Assert
    expect(found).toEqual(named(data, 'inside-range'));
  });

  test('TC-HIS-06 amount returns the exact amount', async ({ api, data }) => {
    // Arrange
    const account = await data.accountWithBalance('A');
    for (const amount of ['1', '2', '3']) {
      await spend(api, data, account, `costs-${amount}`, { amount });
    }

    // Act
    const found = await search(api, data, 'amount:2');

    // Assert
    expect(found).toEqual(named(data, 'costs-2'));
  });

  test('TC-HIS-07 amount_more and amount_less filter by amount', async ({ api, data }) => {
    // Arrange
    const account = await data.accountWithBalance('A');
    for (const amount of ['10', '20', '30']) {
      await spend(api, data, account, `costs-${amount}`, { amount });
    }

    // Act
    const more = await search(api, data, 'amount_more:25');
    const less = await search(api, data, 'amount_less:15');

    // Assert
    expect(more).toEqual(named(data, 'costs-30'));
    expect(less).toEqual(named(data, 'costs-10'));
  });

  test('TC-HIS-08 category_is returns only that category', async ({ api, data }) => {
    // Arrange
    const account = await data.accountWithBalance('A');
    const categoryId = await data.category('food');
    await spend(api, data, account, 'with-category', { category_id: categoryId });
    await spend(api, data, account, 'without-category');

    // Act
    const found = await search(api, data, `category_is:${data.name('food')}`);

    // Assert
    expect(found).toEqual(named(data, 'with-category'));
  });

  test('TC-HIS-09 Several conditions are combined with AND', async ({ api, data }) => {
    // Arrange
    const account = await data.accountWithBalance('A');
    const categoryId = await data.category('food');
    await spend(api, data, account, 'both', { amount: '2', category_id: categoryId });
    await spend(api, data, account, 'category-only', { amount: '5', category_id: categoryId });
    await spend(api, data, account, 'amount-only', { amount: '2' });

    // Act
    const found = await search(api, data, `category_is:${data.name('food')} amount:2`);

    // Assert
    expect(found).toEqual(named(data, 'both'));
  });

  test('TC-HIS-10 Search without a match returns an empty result', async ({ api, data }) => {
    // Arrange: there is a transaction, it just does not match
    const account = await data.accountWithBalance('A');
    await spend(api, data, account, 'coffee');

    // Act
    const found = await searchDescriptions(api, data.name('does-not-exist'));

    // Assert
    expect(found).toEqual([]);
  });

  test('TC-HIS-11 Boundary values of date and amount filters belong to the result', async ({
    api,
    data,
  }) => {
    // Arrange: one transaction just below, one exactly on and one just above each boundary.
    // The documentation says "before", "after", "bigger than" and "less than"; the application
    // includes the boundary value in all four filters (F-014). This test describes that.
    const account = await data.accountWithBalance('A', '1000');
    for (const day of ['09', '10', '11']) {
      await spend(api, data, account, `day-${day}`, { date: `2025-03-${day}` });
    }
    for (const [label, amount] of [
      ['below', '1.99'],
      ['on', '2'],
      ['above', '2.01'],
    ]) {
      await spend(api, data, account, `amount-${label}`, { amount });
    }

    // Act: the amount transactions also have a date, so each query names its own group
    const after = await search(api, data, 'date_after:2025-03-10 description_contains:day-');
    const before = await search(api, data, 'date_before:2025-03-10 description_contains:day-');
    const more = await search(api, data, 'amount_more:2 description_contains:amount-');
    const less = await search(api, data, 'amount_less:2 description_contains:amount-');

    // Assert: the value on the boundary is part of the result
    expect(after).toEqual(named(data, 'day-10', 'day-11'));
    expect(before).toEqual(named(data, 'day-09', 'day-10'));
    expect(more).toEqual(named(data, 'amount-above', 'amount-on'));
    expect(less).toEqual(named(data, 'amount-below', 'amount-on'));
  });
});
