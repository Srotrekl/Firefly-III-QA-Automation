// Data-driven lists of requests that show data without asking for one object by its id.
// User B sends them and must not find anything of user A.
// The addresses were checked in the running application, Firefly III 6.7.14.
import { OWNED_PERIOD } from './owned-resources';
import type { World } from './owned-world';

const PERIOD = `start=${OWNED_PERIOD.start}&end=${OWNED_PERIOD.end}`;

export interface ListRequest {
  path: string;
  /** the type of A's object that the list shows; without it the list shows A's names */
  type?: string;
}

export const LISTS: ListRequest[] = [
  { path: 'accounts' },
  { path: `transactions?${PERIOD}` },
  { path: 'budgets' },
  { path: `budget-limits?${PERIOD}`, type: 'budget limit' },
  { path: 'budgets/transactions-without-budget' },
  { path: 'categories' },
  { path: 'tags' },
  { path: 'subscriptions' },
  { path: 'bills' },
  { path: 'piggy-banks' },
  { path: 'object-groups' },
  { path: 'rule-groups' },
  { path: 'rules' },
  { path: 'recurrences' },
  { path: 'attachments' },
  { path: 'transaction-links', type: 'transaction link' },
  { path: 'available-budgets', type: 'available budget' },
  { path: 'webhooks' },
  { path: 'user-groups', type: 'user group' },
  { path: 'currencies/EUR/accounts' },
  { path: 'currencies/EUR/transactions' },
  { path: 'currencies/EUR/budget-limits', type: 'budget limit' },
  { path: 'currencies/EUR/bills' },
  // "currencies/EUR/rules" and ".../recurrences" are missing: they answer 500 as soon as the user
  // has a rule or a recurrence (finding F-008)
  { path: 'link-types/1/transactions' },
];

/** Searches whose question points at data of user A. */
export const SEARCHES: { label: string; path: (world: World, prefix: string) => string }[] = [
  { label: 'description', path: (_, prefix) => transactions(`description_starts:${prefix}`) },
  { label: 'account id', path: (world) => transactions(`account_id:${world.account.id}`) },
  { label: 'transaction id', path: (world) => transactions(`id:${world.transactionId}`) },
  { label: 'category', path: (world) => transactions(`category_is:${world.categoryName}`) },
  { label: 'budget', path: (world) => transactions(`budget_is:${world.budgetName}`) },
  { label: 'tag', path: (world) => transactions(`tag_is:${world.tagName}`) },
  {
    label: 'account name',
    path: (_, prefix) => `search/accounts?field=name&type=all&query=${prefix}`,
  },
  {
    label: 'account number',
    path: (world) => `search/accounts?field=id&type=all&query=${world.account.id}`,
  },
];

function transactions(query: string): string {
  return `search/transactions?query=${encodeURIComponent(query)}`;
}

export const AUTOCOMPLETES = [
  'accounts',
  'transactions',
  'transactions-with-meta',
  'budgets',
  'categories',
  'tags',
  'bills',
  'subscriptions',
  'piggy-banks',
  'object-groups',
  'rules',
  'rule-groups',
  'recurring',
];

/** Sums over selected objects. The ids in the question are those of user A. */
export const INSIGHTS: ((world: World) => string)[] = [
  (world) => `insight/expense/asset?${PERIOD}&accounts[]=${world.account.id}`,
  (world) => `insight/expense/expense?${PERIOD}&accounts[]=${world.account.id}`,
  (world) => `insight/expense/total?${PERIOD}&accounts[]=${world.account.id}`,
];

/**
 * CSV exports; each one contains the names of what it exports. "piggy-banks" is missing: it
 * answers 500 as soon as the user has a piggy bank (finding F-009).
 */
export const EXPORTS = [
  'accounts',
  'transactions',
  'budgets',
  'categories',
  'tags',
  'bills',
  'subscriptions',
  'recurring',
  'rules',
];

export function exportPath(kind: string): string {
  return `data/export/${kind}?${PERIOD}&type=csv`;
}

export const CHARTS: ((world: World) => string)[] = [
  (world) => `chart/account/overview?${PERIOD}&accounts[]=${world.account.id}`,
  () => `chart/budget/overview?${PERIOD}`,
  () => `chart/category/overview?${PERIOD}`,
];
