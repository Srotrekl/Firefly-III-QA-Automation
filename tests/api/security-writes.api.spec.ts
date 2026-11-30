// Data isolation on writing: user B tries to use data of user A, or to give data to another user.
import type { APIRequestContext, APIResponse } from '@playwright/test';
import { balanceInCents, type Account } from '../../src/api/accounts';
import { listResources, ownUserGroupId } from '../../src/api/resources';
import { expectValidationError, successBody } from '../../src/api/responses';
import {
  createTransaction,
  postTransaction,
  putTransaction,
  type NewSplit,
} from '../../src/api/transactions';
import type { SingleResponse, TransactionAttributes } from '../../src/api/types';
import { readCurrentUser } from '../../src/api/users';
import { OWNED_TYPES, type Owner } from '../../src/data/owned-resources';
import type { TestData } from '../../src/data/test-data';
import { expect, test } from '../../src/fixtures/data.fixtures';

/** The ids of the transactions that user A has on an account or an object. */
async function transactionsAt(api: APIRequestContext, url: string): Promise<string[]> {
  const entries = await listResources(api, `${url}/transactions`);
  return entries.map((entry) => entry.id).sort();
}

interface Parties {
  mine: Account;
  theirs: Account;
}

/** Transactions that user B sends with an account of user A in them. */
const USES_OF_MY_ACCOUNT: {
  label: string;
  field: 'source_id' | 'destination_id';
  split: (their: TestData, parties: Parties) => NewSplit;
}[] = [
  {
    label: 'withdrawal from my account',
    field: 'source_id',
    split: (their, { mine }) => their.withdrawal(mine, '7'),
  },
  {
    label: 'withdrawal into my account',
    field: 'destination_id',
    split: (their, { mine, theirs }) =>
      their.withdrawal(theirs, '7', { destination_name: undefined, destination_id: mine.id }),
  },
  {
    label: 'deposit into my account',
    field: 'destination_id',
    split: (their, { mine }) => their.deposit(mine, '7'),
  },
  {
    label: 'transfer from my account',
    field: 'source_id',
    split: (their, { mine, theirs }) => their.transfer(mine, theirs, '7'),
  },
  {
    label: 'transfer into my account',
    field: 'destination_id',
    split: (their, { mine, theirs }) => their.transfer(theirs, mine, '7'),
  },
];

/** Requests of user B that point at an object of user A. */
const REFERENCES: {
  label: string;
  /** the type of A's object, see OWNED_TYPES */
  target: string;
  field: string;
  send: (apiB: APIRequestContext, their: TestData, id: string) => Promise<APIResponse>;
}[] = [
  ...(['budget', 'category', 'bill'] as const).map((target) => ({
    label: `a transaction with my ${target}`,
    target,
    field: `transactions.0.${target}_id`,
    send: async (apiB: APIRequestContext, their: TestData, id: string) => {
      const account = await their.accountWithBalance('B');
      return postTransaction(apiB, [their.withdrawal(account, '7', { [`${target}_id`]: id })]);
    },
  })),
  {
    label: 'a piggy bank on my account',
    target: 'account',
    field: 'accounts.0.account_id',
    send: (apiB, their, id) =>
      apiB.post('/api/v1/piggy-banks', {
        data: {
          name: their.name('piggy'),
          accounts: [{ account_id: id }],
          target_amount: '50',
          start_date: '2025-03-10',
          transaction_currency_code: 'EUR',
        },
      }),
  },
  {
    label: 'a recurring payment from my account',
    target: 'account',
    field: 'transactions.0.source_id',
    send: (apiB, their, id) =>
      apiB.post('/api/v1/recurrences', {
        data: {
          type: 'withdrawal',
          title: their.name('recurrence'),
          first_date: '2030-01-01',
          repeat_until: '2030-06-01',
          repetitions: [{ type: 'monthly', moment: '1' }],
          transactions: [
            {
              description: their.name('recurring'),
              amount: '3',
              source_id: id,
              destination_name: their.name('shop'),
            },
          ],
        },
      }),
  },
  {
    label: 'an attachment on my account',
    target: 'account',
    field: 'attachable_id',
    send: (apiB, their, id) =>
      apiB.post('/api/v1/attachments', {
        data: { filename: their.name('file.txt'), attachable_type: 'Account', attachable_id: id },
      }),
  },
  {
    label: 'an attachment on my transaction',
    target: 'transaction journal',
    field: 'attachable_id',
    send: (apiB, their, id) =>
      apiB.post('/api/v1/attachments', {
        data: {
          filename: their.name('file.txt'),
          attachable_type: 'TransactionJournal',
          attachable_id: id,
        },
      }),
  },
  {
    label: 'a link to my transaction',
    target: 'transaction journal',
    field: 'outward_id',
    send: async (apiB, their, id) => {
      const account = await their.accountWithBalance('B');
      const response = await postTransaction(apiB, [their.withdrawal(account, '7')]);
      const body = await successBody<SingleResponse<TransactionAttributes>>(response);
      return apiB.post('/api/v1/transaction-links', {
        data: {
          link_type_id: '1',
          inward_id: body.data.attributes.transactions[0].transaction_journal_id,
          outward_id: id,
        },
      });
    },
  },
  {
    label: 'a rule in my rule group',
    target: 'rule group',
    field: 'rule_group_id',
    send: (apiB, their, id) =>
      apiB.post('/api/v1/rules', {
        data: {
          title: their.name('rule'),
          rule_group_id: id,
          trigger: 'store-journal',
          triggers: [{ type: 'description_contains', value: their.name('never') }],
          actions: [{ type: 'add_tag', value: their.name('rule-tag') }],
        },
      }),
  },
  {
    label: 'an account in my object group',
    target: 'object group',
    field: 'object_group_id',
    send: (apiB, their, id) =>
      apiB.post('/api/v1/accounts', {
        data: {
          name: their.name('grouped'),
          type: 'asset',
          account_role: 'defaultAsset',
          object_group_id: id,
        },
      }),
  },
];

/** One object of user A that a request of user B will point at. */
async function createTarget(owner: Owner, target: string): Promise<string> {
  if (target === 'account') {
    return (await owner.data.accountWithBalance('A')).id;
  }
  const type = OWNED_TYPES.find((entry) => entry.type === target)!;
  return (await type.create(owner)).id;
}

const BULK_MOVES: { direction: string; order: (parties: Parties) => [Account, Account] }[] = [
  { direction: 'from my account', order: ({ mine, theirs }) => [mine, theirs] },
  { direction: 'into my account', order: ({ mine, theirs }) => [theirs, mine] },
];

/** Object types that user B creates with fields that name user A as the owner. */
const CREATABLE: { path: string; body: (name: string) => object }[] = [
  { path: 'accounts', body: (name) => ({ name, type: 'asset', account_role: 'defaultAsset' }) },
  { path: 'budgets', body: (name) => ({ name }) },
  { path: 'categories', body: (name) => ({ name }) },
  { path: 'tags', body: (tag) => ({ tag }) },
  {
    path: 'subscriptions',
    body: (name) => ({
      name,
      amount_min: '1',
      amount_max: '2',
      date: '2025-03-10',
      repeat_freq: 'monthly',
    }),
  },
  { path: 'rule-groups', body: (title) => ({ title }) },
];

/** What a request may carry to claim another owner. */
async function ownerFields(api: APIRequestContext) {
  const userId = (await readCurrentUser(api)).id;
  const groupId = await ownUserGroupId(api);
  return {
    user: { user_id: userId, user: userId },
    group: { user_group_id: groupId, user_group: groupId },
    groupQuery: `?user_group_id=${groupId}`,
  };
}

/** The object belongs to user B: B can read it and user A cannot. */
async function expectOwnedByB(
  api: APIRequestContext,
  apiB: APIRequestContext,
  url: string,
): Promise<void> {
  expect((await apiB.get(url)).status(), `B reads ${url}`).toBe(200);
  expect((await api.get(url)).status(), `A reads ${url}`).toBe(404);
}

/** For each target the list that would show something connected to it. */
const RELATED: Record<string, (id: string) => string> = {
  account: (id) => `accounts/${id}/transactions`,
  budget: (id) => `budgets/${id}/transactions`,
  category: (id) => `categories/${id}/transactions`,
  bill: (id) => `bills/${id}/transactions`,
  'transaction journal': (id) => `transaction-journals/${id}/links`,
  'rule group': (id) => `rule-groups/${id}/rules`,
  'object group': (id) => `object-groups/${id}/piggy-banks`,
};

test.describe('Writing across users', { tag: ['@regression', '@security'] }, () => {
  for (const { label, field, split } of USES_OF_MY_ACCOUNT) {
    test(`TC-SEC-17 Another user cannot use my account: ${label}`, async ({
      api,
      apiB,
      data,
      dataB,
    }) => {
      // Arrange
      const mine = await data.accountWithBalance('A');
      const theirs = await dataB.accountWithBalance('B');
      const before = await transactionsAt(api, `/api/v1/accounts/${mine.id}`);

      // Act
      const response = await postTransaction(apiB, [split(dataB, { mine, theirs })]);

      // Assert
      await expectValidationError(response, `transactions.0.${field}`);
      expect(await balanceInCents(api, mine.id)).toBe(10000);
      expect(await transactionsAt(api, `/api/v1/accounts/${mine.id}`)).toEqual(before);
      expect(await balanceInCents(apiB, theirs.id)).toBe(10000);
    });
  }

  test('TC-SEC-17 Another user cannot use my account: moving an own transaction onto it', async ({
    api,
    apiB,
    data,
    dataB,
  }) => {
    // Arrange
    const mine = await data.accountWithBalance('A');
    const theirs = await dataB.accountWithBalance('B');
    const id = await createTransaction(apiB, dataB.withdrawal(theirs, '7'));

    // Act
    const response = await putTransaction(apiB, id, { source_id: mine.id });

    // Assert
    await expectValidationError(response, 'transactions.0.source_id');
    expect(await balanceInCents(api, mine.id)).toBe(10000);
    expect(await balanceInCents(apiB, theirs.id)).toBe(9300);
  });

  for (const { label, target, field, send } of REFERENCES) {
    test(`TC-SEC-18 Another user cannot connect own data to mine: ${label}`, async ({
      api,
      apiB,
      data,
      dataB,
    }) => {
      // Arrange
      const id = await createTarget({ api, data }, target);
      const mine = () => listResources(api, `/api/v1/${RELATED[target](id)}`);
      const before = (await mine()).map((entry) => entry.id);

      // Act
      const response = await send(apiB, dataB, id);

      // Assert
      await expectValidationError(response, field);
      expect((await mine()).map((entry) => entry.id)).toEqual(before);
    });
  }

  test('TC-SEC-18 Another user cannot connect own data to mine: my subscription is ignored', async ({
    api,
    apiB,
    data,
    dataB,
  }) => {
    // Arrange
    const type = OWNED_TYPES.find((entry) => entry.type === 'subscription')!;
    const subscription = await type.create({ api, data });
    const theirs = await dataB.accountWithBalance('B');

    // Act: this field is not refused, it must simply have no effect
    const response = await postTransaction(apiB, [
      dataB.withdrawal(theirs, '7', { subscription_id: subscription.id }),
    ]);

    // Assert
    const body = await successBody<SingleResponse<TransactionAttributes>>(response);
    expect(body.data.attributes.transactions[0].bill_id).toBeNull();
    expect(await transactionsAt(api, subscription.url)).toEqual([]);
  });

  for (const { direction, order } of BULK_MOVES) {
    test(`TC-SEC-19 Another user cannot move transactions in bulk: ${direction}`, async ({
      api,
      apiB,
      data,
      dataB,
    }) => {
      // Arrange
      const mine = await data.accountWithBalance('A');
      const theirs = await dataB.accountWithBalance('B');
      await createTransaction(api, data.withdrawal(mine, '25'));
      await createTransaction(apiB, dataB.withdrawal(theirs, '7'));
      const [from, to] = order({ mine, theirs });
      const query = JSON.stringify({
        where: { account_id: Number(from.id) },
        update: { account_id: Number(to.id) },
      });

      // Act
      const response = await apiB.post('/api/v1/data/bulk/transactions', { params: { query } });

      // Assert
      await expectValidationError(response, 'query');
      expect(await balanceInCents(api, mine.id)).toBe(7500);
      expect(await balanceInCents(apiB, theirs.id)).toBe(9300);
    });
  }

  for (const { path, body } of CREATABLE) {
    test(`TC-SEC-20 Extra owner fields in a new object do not give it away: ${path}`, async ({
      api,
      apiB,
      dataB,
    }) => {
      // Arrange
      const { user, group, groupQuery } = await ownerFields(api);
      const variants = [
        { label: 'user id', extra: user, query: '' },
        { label: 'user group id', extra: group, query: '' },
        { label: 'user group id in the address', extra: {}, query: groupQuery },
      ];

      for (const [index, { label, extra, query }] of variants.entries()) {
        await test.step(label, async () => {
          // Act
          const response = await apiB.post(`/api/v1/${path}${query}`, {
            data: { ...body(dataB.name(`claim-${index}`)), ...extra },
          });

          // Assert: the object is created, and it belongs to the sender
          const created = await successBody<SingleResponse<unknown>>(response);
          const url = `/api/v1/${path}/${created.data.id}`;
          dataB.deleteLater(url);
          await expectOwnedByB(api, apiB, url);
        });
      }
    });
  }

  test('TC-SEC-20 Extra owner fields in a new object do not give it away: transaction', async ({
    api,
    apiB,
    dataB,
  }) => {
    // Arrange
    const { user, group, groupQuery } = await ownerFields(api);
    const theirs = await dataB.accountWithBalance('B');
    const send = (extra: object, query = '') =>
      apiB.post(`/api/v1/transactions${query}`, {
        data: {
          error_if_duplicate_hash: false,
          ...extra,
          transactions: [{ ...dataB.withdrawal(theirs, '7'), ...extra }],
        },
      });

    // Act
    const withUser = await send(user);
    const withGroup = await send(group);
    const withGroupInAddress = await send({}, groupQuery);

    // Assert: a foreign user id is ignored, a foreign user group is refused
    const created = await successBody<SingleResponse<unknown>>(withUser);
    await expectOwnedByB(api, apiB, `/api/v1/transactions/${created.data.id}`);
    expect(withGroup.status()).toBe(401);
    expect(withGroupInAddress.status()).toBe(401);
    expect(await balanceInCents(apiB, theirs.id)).toBe(9300);
  });

  for (const { path, body } of CREATABLE) {
    test(`TC-SEC-21 Extra owner fields in a change do not give the object away: ${path}`, async ({
      api,
      apiB,
      dataB,
    }) => {
      // Arrange
      const { user, group, groupQuery } = await ownerFields(api);
      const id = await dataB.create(`/api/v1/${path}`, body(dataB.name('own')));
      const url = `/api/v1/${path}/${id}`;

      // Act
      const response = await apiB.put(`${url}${groupQuery}`, {
        data: { ...body(dataB.name('changed')), ...user, ...group },
      });

      // Assert: the change is accepted, the owner stays
      const changed = await successBody<SingleResponse<Record<string, unknown>>>(response);
      expect(Object.values(changed.data.attributes)).toContain(dataB.name('changed'));
      await expectOwnedByB(api, apiB, url);
    });
  }

  test('TC-SEC-21 Extra owner fields in a change do not give the object away: transaction', async ({
    api,
    apiB,
    dataB,
  }) => {
    // Arrange
    const { user, group, groupQuery } = await ownerFields(api);
    const theirs = await dataB.accountWithBalance('B');
    const id = await createTransaction(apiB, dataB.withdrawal(theirs, '7'));
    const url = `/api/v1/transactions/${id}`;
    const categoryName = dataB.name('changed-category');

    // Act: the change also creates a category, which must belong to the sender too
    const response = await apiB.put(`${url}${groupQuery}`, {
      data: {
        ...user,
        ...group,
        transactions: [{ amount: '8', category_name: categoryName }],
      },
    });

    // Assert: unlike a new transaction, a change ignores the foreign user group
    expect(response.status()).toBe(200);
    expect(await balanceInCents(apiB, theirs.id)).toBe(9200);
    await expectOwnedByB(api, apiB, url);
    const categories = async (client: APIRequestContext) =>
      (await listResources<{ name: string }>(client, '/api/v1/categories')).filter(
        (category) => category.attributes.name === categoryName,
      );
    const created = await categories(apiB);
    expect(created).toHaveLength(1);
    dataB.deleteLater(`/api/v1/categories/${created[0].id}`);
    expect(await categories(api)).toEqual([]);
  });
});
