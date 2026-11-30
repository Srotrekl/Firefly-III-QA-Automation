import {
  balanceInCents,
  createAccount,
  deleteAccount,
  postAccount,
  putAccount,
  readAccount,
  searchAccounts,
} from '../../src/api/accounts';
import { expectValidationError } from '../../src/api/responses';
import { createTransaction, getTransaction } from '../../src/api/transactions';
import { randomIban } from '../../src/data/iban';
import { DAY_BEFORE_OPENING_DATE, OPENING_DATE } from '../../src/data/test-data';
import { expect, test } from '../../src/fixtures/data.fixtures';

test.describe('Accounts API', { tag: '@regression' }, () => {
  test('TC-ACC-01 Asset account without a name is rejected', async ({ api, data }) => {
    // Act
    const response = await postAccount(api, { type: 'asset', account_role: 'defaultAsset' });
    await data.deleteLaterIfCreated(response);

    // Assert
    await expectValidationError(response, 'name');
  });

  test('TC-ACC-02 Duplicate asset account name is rejected', async ({ api, data }) => {
    // Arrange
    const existing = await data.assetAccount('A');

    // Act
    const response = await postAccount(api, {
      name: existing.name,
      type: 'asset',
      account_role: 'defaultAsset',
    });

    // Assert
    await expectValidationError(response, 'name');
  });

  test('TC-ACC-03 Invalid IBAN is rejected', async ({ api, data }) => {
    // Act
    const response = await postAccount(api, {
      name: data.name('A'),
      type: 'asset',
      account_role: 'defaultAsset',
      iban: 'XX00',
    });

    // Assert
    await expectValidationError(response, 'iban');
  });

  test('TC-ACC-04 Duplicate IBAN is rejected', async ({ api, data }) => {
    // Arrange
    const iban = randomIban();
    const asset = { type: 'asset', account_role: 'defaultAsset', iban } as const;
    await createAccount(api, { ...asset, name: data.name('A') });

    // Act
    const response = await postAccount(api, { ...asset, name: data.name('B') });

    // Assert
    await expectValidationError(response, 'iban');
  });

  test('TC-ACC-05 Expense and revenue account can share an IBAN', async ({ api, data }) => {
    // Arrange
    const iban = randomIban();
    await createAccount(api, { name: data.name('shop'), type: 'expense', iban });

    // Act
    const response = await postAccount(api, {
      name: data.name('employer'),
      type: 'revenue',
      iban,
    });

    // Assert
    expect(response.status(), await response.text()).toBe(200);
  });

  test('TC-ACC-06 Opening balance without a date is rejected', async ({ api, data }) => {
    // Act
    const response = await postAccount(api, {
      name: data.name('A'),
      type: 'asset',
      account_role: 'defaultAsset',
      opening_balance: '5',
    });

    // Assert
    await expectValidationError(response, 'opening_balance_date');
  });

  test('TC-ACC-07 Opening balance is the account balance', async ({ api, data }) => {
    // Act
    const account = await data.accountWithBalance('A', '100');

    // Assert
    expect(await balanceInCents(api, account.id)).toBe(10000);
  });

  test('TC-ACC-08 Balance before the opening date is zero', async ({ api, data }) => {
    // Arrange
    const account = await data.accountWithBalance('A', '100');

    // Act
    const before = await balanceInCents(api, account.id, DAY_BEFORE_OPENING_DATE);
    const onTheDay = await balanceInCents(api, account.id, OPENING_DATE);

    // Assert: the second value proves that the "date" parameter really selects a day
    expect(before).toBe(0);
    expect(onTheDay).toBe(10000);
  });

  test('TC-ACC-09 Account can be renamed', async ({ api, data }) => {
    // Arrange
    const account = await data.assetAccount('A');
    const newName = data.name('renamed');

    // Act
    const response = await putAccount(api, account.id, { name: newName });

    // Assert
    expect(response.status()).toBe(200);
    expect((await readAccount(api, account.id)).name).toBe(newName);
  });

  test('TC-ACC-10 Deleting an account removes its transactions and restores the other balance', async ({
    api,
    data,
  }) => {
    // Arrange
    const deleted = await data.accountWithBalance('A');
    const other = await data.assetAccount('B');
    const transferId = await createTransaction(api, data.transfer(deleted, other, '20'));
    expect(await balanceInCents(api, other.id)).toBe(2000);

    // Act
    const response = await deleteAccount(api, deleted.id);

    // Assert
    expect(response.status()).toBe(204);
    expect(await balanceInCents(api, other.id)).toBe(0);
    expect((await getTransaction(api, transferId)).status()).toBe(404);
  });

  test('TC-ACC-12 New destination name creates an expense account', async ({ api, data }) => {
    // Arrange
    const account = await data.accountWithBalance('A');
    const shopName = data.name('new-shop');

    // Act
    await createTransaction(api, data.withdrawal(account, '1', { destination_name: shopName }));

    // Assert
    const found = await searchAccounts(api, shopName);
    expect(found.map(({ name, type }) => ({ name, type }))).toEqual([
      { name: shopName, type: 'expense' },
    ]);
  });
});
