// "The world of user A": one object of every type, plus a transaction with a category, a budget,
// a tag and a subscription. The tests then look whether user B can see any of it.
import { successBody } from '../api/responses';
import type { SingleResponse, TransactionAttributes } from '../api/types';
import { OWNED_PERIOD, OWNED_TYPES, type Owner } from './owned-resources';

export interface World {
  /** the id of the object of each type, e.g. ids.get('budget') */
  ids: Map<string, string>;
  account: { id: string; name: string };
  transactionId: string;
  categoryName: string;
  budgetName: string;
  tagName: string;
}

export async function createWorld(owner: Owner): Promise<World> {
  const { api, data } = owner;
  const ids = new Map<string, string>();
  for (const type of OWNED_TYPES.filter((entry) => !entry.exclusive)) {
    // every type creates its own accounts, so each one needs names of its own
    const ownData = data.child();
    ids.set(type.type, (await type.create({ api, data: ownData })).id);
  }

  const account = await data.accountWithBalance('world');
  const categoryName = data.name('world-category');
  const budgetName = data.name('world-budget');
  const tagName = data.name('world-tag');
  const categoryId = await data.create('/api/v1/categories', { name: categoryName });
  const budgetId = await data.create('/api/v1/budgets', { name: budgetName });
  await data.create('/api/v1/budgets/' + budgetId + '/limits', { ...OWNED_PERIOD, amount: '100' });
  await data.create('/api/v1/tags', { tag: tagName });
  const response = await api.post('/api/v1/transactions', {
    data: {
      error_if_duplicate_hash: false,
      transactions: [
        data.withdrawal(account, '25', {
          date: '2025-03-10',
          category_id: categoryId,
          budget_id: budgetId,
          tags: [tagName],
        }),
      ],
    },
  });
  const body = await successBody<SingleResponse<TransactionAttributes>>(response);
  return {
    ids,
    account,
    transactionId: body.data.id,
    categoryName,
    budgetName,
    tagName,
  };
}
