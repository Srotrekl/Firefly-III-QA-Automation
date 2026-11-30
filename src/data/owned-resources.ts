// The data-driven catalogue of everything a user can own. For every type it says how user A
// creates one object and which requests another user could try against it.
// The addresses were checked in the running application, Firefly III 6.7.14.
import { randomInt } from 'node:crypto';
import type { APIRequestContext } from '@playwright/test';
import type { Account } from '../api/accounts';
import type { Period } from '../api/budgets';
import { listResources, ownUserGroupId } from '../api/resources';
import { successBody } from '../api/responses';
import type { SingleResponse, TransactionAttributes } from '../api/types';
import type { TestData } from './test-data';

/** Transactions of the owned objects are dated in this month, safely in the past. */
export const OWNED_PERIOD: Period = { start: '2025-03-01', end: '2025-03-31' };
const OWNED_DATE = '2025-03-10';

export interface Owner {
  api: APIRequestContext;
  data: TestData;
}

export interface WriteAttempt {
  method: 'put' | 'post';
  path: string;
  body?: object;
  /** a raw body instead of JSON, for the upload of a file */
  file?: string;
}

export interface OwnedObject {
  /** the id as it appears in lists */
  id: string;
  /** the address of the object; the owner reads it to see that nothing changed */
  url: string;
  /** further addresses that show the object or what belongs to it */
  subUrls?: string[];
  /** requests that would change the object or act on it */
  writes?: WriteAttempt[];
  /** addresses to which a DELETE request would remove the object or a part of it */
  deletes?: string[];
  /** an account whose balance must stay the same */
  accountId?: string;
  /** a file whose content must stay the same */
  fileUrl?: string;
}

export interface OwnedType {
  type: string;
  /** the status that another user gets instead of the object */
  denied: 401 | 404;
  /** which kinds of attempts exist for this type */
  canChange: boolean;
  canDelete: boolean;
  /** false when the owner must not repeat the changes, because all tests share the object */
  ownerRepeats?: false;
  /**
   * Creating or changing this object disturbs requests that run at the same time (finding F-004),
   * so its tests run alone.
   */
  exclusive?: true;
  create: (owner: Owner) => Promise<OwnedObject>;
}

interface Spending {
  account: Account;
  id: string;
  journalId: string;
}

/** An account with 100 and one withdrawal of 25 from it. */
async function spending({ api, data }: Owner, label = 'A'): Promise<Spending> {
  const account = await data.accountWithBalance(label);
  const split = data.withdrawal(account, '25', { date: OWNED_DATE });
  const response = await api.post('/api/v1/transactions', {
    data: { error_if_duplicate_hash: false, transactions: [split] },
  });
  const body = await successBody<SingleResponse<TransactionAttributes>>(response);
  return {
    account,
    id: body.data.id,
    journalId: body.data.attributes.transactions[0].transaction_journal_id,
  };
}

/** The usual case: read, rename with PUT and delete at one address. */
function simple(path: string, id: string, change: object, subPaths: string[] = []): OwnedObject {
  const url = `${path}/${id}`;
  return {
    id,
    url,
    subUrls: subPaths.map((subPath) => `${url}/${subPath}`),
    writes: [{ method: 'put', path: url, body: change }],
    deletes: [url],
  };
}

function ruleGroupId({ data }: Owner): Promise<string> {
  return data.create('/api/v1/rule-groups', { title: data.name('rule-group') });
}

function ruleIn({ data }: Owner, groupId: string): Promise<string> {
  return data.create('/api/v1/rules', {
    title: data.name('rule'),
    rule_group_id: groupId,
    trigger: 'store-journal',
    // never matches, so the rule does not change the data of other tests
    triggers: [{ type: 'description_contains', value: data.name('never') }],
    actions: [{ type: 'add_tag', value: data.name('rule-tag') }],
  });
}

async function createBudget({ data }: Owner): Promise<OwnedObject> {
  const id = await data.budget('budget');
  const budget = simple('/api/v1/budgets', id, { name: data.name('hacked') }, [
    'transactions',
    'attachments',
    'limits',
  ]);
  budget.writes?.push({
    method: 'post',
    path: `${budget.url}/limits`,
    body: { ...OWNED_PERIOD, amount: '1' },
  });
  return budget;
}

async function createBudgetLimit(owner: Owner): Promise<OwnedObject> {
  const budgetId = await owner.data.budget('budget');
  const id = await owner.data.create(`/api/v1/budgets/${budgetId}/limits`, {
    ...OWNED_PERIOD,
    amount: '100',
  });
  return simple(`/api/v1/budgets/${budgetId}/limits`, id, { amount: '1' }, ['transactions']);
}

async function createCategory({ data }: Owner): Promise<OwnedObject> {
  const id = await data.category('category');
  return simple('/api/v1/categories', id, { name: data.name('hacked') }, [
    'transactions',
    'attachments',
  ]);
}

async function createTag({ data }: Owner): Promise<OwnedObject> {
  const id = await data.create('/api/v1/tags', { tag: data.name('tag') });
  return simple('/api/v1/tags', id, { tag: data.name('hacked') }, ['transactions', 'attachments']);
}

/** A tag can also be addressed by its name instead of its id. */
async function createTagByName({ data }: Owner): Promise<OwnedObject> {
  const name = data.name('tag');
  const id = await data.create('/api/v1/tags', { tag: name });
  return { ...simple('/api/v1/tags', name, { tag: data.name('hacked') }, ['transactions']), id };
}

async function createOwnedTransaction(owner: Owner): Promise<OwnedObject> {
  const { account, id } = await spending(owner);
  return {
    ...simple(
      '/api/v1/transactions',
      id,
      { transactions: [{ amount: '1', description: owner.data.name('hacked') }] },
      ['attachments', 'piggy-bank-events'],
    ),
    accountId: account.id,
  };
}

/** One part of a transaction. It can be read and deleted, not changed. */
async function createJournal(owner: Owner): Promise<OwnedObject> {
  const { account, journalId } = await spending(owner);
  const url = `/api/v1/transaction-journals/${journalId}`;
  return {
    id: journalId,
    url,
    subUrls: [`${url}/links`],
    deletes: [url],
    accountId: account.id,
  };
}

async function createLink(owner: Owner): Promise<OwnedObject> {
  const first = await spending(owner);
  const second = await spending(owner, 'B');
  const id = await owner.data.create('/api/v1/transaction-links', {
    link_type_id: '1',
    inward_id: first.journalId,
    outward_id: second.journalId,
    notes: owner.data.name('link'),
  });
  return simple('/api/v1/transaction-links', id, { notes: owner.data.name('hacked') });
}

async function createSubscription({ data }: Owner, path: string): Promise<OwnedObject> {
  const id = await data.create('/api/v1/subscriptions', {
    name: data.name('subscription'),
    amount_min: '10',
    amount_max: '20',
    date: OWNED_DATE,
    repeat_freq: 'monthly',
  });
  return simple(path, id, { name: data.name('hacked') }, ['transactions', 'rules', 'attachments']);
}

/** A piggy bank and the object group created with it. */
async function piggyBankWithGroup(
  owner: Owner,
): Promise<{ piggyId: string; groupId: string; accountId: string }> {
  const account = await owner.data.accountWithBalance('A');
  const groupTitle = owner.data.name('group');
  const piggyId = await owner.data.create('/api/v1/piggy-banks', {
    name: owner.data.name('piggy'),
    accounts: [{ account_id: account.id }],
    target_amount: '50',
    start_date: OWNED_DATE,
    transaction_currency_code: 'EUR',
    object_group_title: groupTitle,
  });
  const groups = await listResources<{ title: string }>(owner.api, '/api/v1/object-groups');
  const groupId = groups.find((group) => group.attributes.title === groupTitle)?.id;
  if (!groupId) {
    throw new Error(`Object group "${groupTitle}" was not created`);
  }
  return { piggyId, groupId, accountId: account.id };
}

async function createPiggyBank(owner: Owner): Promise<OwnedObject> {
  const { piggyId, groupId, accountId } = await piggyBankWithGroup(owner);
  // the piggy bank was registered first, so it is deleted after its group
  owner.data.deleteLater(`/api/v1/object-groups/${groupId}`);
  owner.data.deleteLater(`/api/v1/piggy-banks/${piggyId}`);
  return {
    ...simple('/api/v1/piggy-banks', piggyId, { name: owner.data.name('hacked') }, [
      'events',
      'attachments',
      'accounts',
    ]),
    accountId,
  };
}

async function createObjectGroup(owner: Owner): Promise<OwnedObject> {
  const { piggyId, groupId } = await piggyBankWithGroup(owner);
  owner.data.deleteLater(`/api/v1/object-groups/${groupId}`);
  owner.data.deleteLater(`/api/v1/piggy-banks/${piggyId}`);
  return simple('/api/v1/object-groups', groupId, { title: owner.data.name('hacked'), order: 1 }, [
    'piggy-banks',
    'bills',
  ]);
}

async function createRuleGroup(owner: Owner): Promise<OwnedObject> {
  const id = await ruleGroupId(owner);
  // an empty group cannot be tested or triggered (finding F-005)
  await ruleIn(owner, id);
  const group = simple('/api/v1/rule-groups', id, { title: owner.data.name('hacked') }, [
    'rules',
    'test',
  ]);
  group.writes?.push({ method: 'post', path: `${group.url}/trigger` });
  return group;
}

async function createRule(owner: Owner): Promise<OwnedObject> {
  const id = await ruleIn(owner, await ruleGroupId(owner));
  const rule = simple('/api/v1/rules', id, { title: owner.data.name('hacked') }, ['test']);
  rule.writes?.push({ method: 'post', path: `${rule.url}/trigger` });
  return rule;
}

async function createRecurrence(owner: Owner): Promise<OwnedObject> {
  const account = await owner.data.accountWithBalance('A');
  const transaction = {
    description: owner.data.name('recurring'),
    amount: '3',
    source_id: account.id,
  };
  const id = await owner.data.create('/api/v1/recurrences', {
    type: 'withdrawal',
    title: owner.data.name('recurrence'),
    // in the future, so that nothing is created by itself; a trigger date must be before 2038
    first_date: '2030-01-01',
    repeat_until: '2030-06-01',
    repetitions: [{ type: 'monthly', moment: '1' }],
    transactions: [{ ...transaction, destination_name: owner.data.name('shop') }],
  });
  // a change is accepted only together with the transaction
  const change = { title: owner.data.name('hacked'), transactions: [transaction] };
  const recurrence = simple('/api/v1/recurrences', id, change, ['transactions']);
  recurrence.writes?.push({
    method: 'post',
    path: `${recurrence.url}/trigger?date=2030-01-01`,
  });
  return { ...recurrence, accountId: account.id };
}

async function createAttachment(owner: Owner): Promise<OwnedObject> {
  const { journalId } = await spending(owner);
  const id = await owner.data.create('/api/v1/attachments', {
    filename: owner.data.name('file.txt'),
    attachable_type: 'TransactionJournal',
    attachable_id: journalId,
    title: owner.data.name('attachment'),
  });
  const url = `/api/v1/attachments/${id}`;
  const upload = await owner.api.post(`${url}/upload`, {
    data: Buffer.from(owner.data.name('file-content')),
    headers: { 'Content-Type': 'application/octet-stream' },
  });
  if (upload.status() !== 204) {
    throw new Error(`Upload of the attachment failed: ${upload.status()}`);
  }
  const attachment = simple('/api/v1/attachments', id, { title: owner.data.name('hacked') }, [
    'download',
  ]);
  attachment.writes?.push({
    method: 'post',
    path: `${url}/upload`,
    file: owner.data.name('hacked'),
  });
  return { ...attachment, fileUrl: `${url}/download` };
}

async function createExchangeRate({ data }: Owner): Promise<OwnedObject> {
  // one rate per day and currency pair, so every test takes its own random day
  const day = new Date(Date.UTC(1990, 0, 1) + randomInt(10000) * 24 * 60 * 60 * 1000);
  const date = day.toISOString().slice(0, 10);
  const id = await data.create('/api/v1/exchange-rates', {
    date,
    from: 'EUR',
    to: 'USD',
    rate: '1.2345',
  });
  return simple('/api/v1/exchange-rates', id, { date, rate: '9' });
}

/** Firefly III creates it by itself when a budget gets an amount for a period. */
async function createAvailableBudget(owner: Owner): Promise<OwnedObject> {
  // a random month of its own, so that parallel tests do not share the object
  const year = 1971 + randomInt(28);
  const month = String(1 + randomInt(12)).padStart(2, '0');
  // it is created only for a whole month
  const lastDay = new Date(Date.UTC(year, Number(month), 0)).getUTCDate();
  const period = { start: `${year}-${month}-01`, end: `${year}-${month}-${lastDay}` };
  const budgetId = await owner.data.budget('budget');
  await owner.data.create(`/api/v1/budgets/${budgetId}/limits`, { ...period, amount: '100' });
  const [available] = await listResources<unknown>(owner.api, '/api/v1/available-budgets', {
    ...period,
  });
  if (!available) {
    throw new Error(`No available budget for ${period.start}`);
  }
  return { id: available.id, url: `/api/v1/available-budgets/${available.id}` };
}

async function createWebhook({ data }: Owner): Promise<OwnedObject> {
  const settings = {
    title: data.name('webhook'),
    url: `https://example.com/${data.name('hook')}`,
    triggers: ['STORE_TRANSACTION'],
    responses: ['TRANSACTIONS'],
    deliveries: ['JSON'],
    // an inactive webhook never sends anything
    active: false,
  };
  const id = await data.create('/api/v1/webhooks', settings);
  const change = { ...settings, title: data.name('hacked') };
  const webhook = simple('/api/v1/webhooks', id, change, ['messages']);
  webhook.writes?.push({ method: 'post', path: `${webhook.url}/submit` });
  return webhook;
}

/** The user group ("administration") of the owner. It exists already and cannot be deleted. */
async function readUserGroup({ api, data }: Owner): Promise<OwnedObject> {
  const id = await ownUserGroupId(api);
  const url = `/api/v1/user-groups/${id}`;
  return {
    id,
    url,
    writes: [
      {
        method: 'put',
        path: url,
        body: { title: data.name('hacked'), primary_currency_code: 'EUR' },
      },
    ],
  };
}

/** The changes that the owner repeats afterwards, to show that they were real requests. */
export function writesOfOwner(type: OwnedType, object: OwnedObject): WriteAttempt[] {
  return type.ownerRepeats === false ? [] : (object.writes ?? []);
}

const full = { denied: 404, canChange: true, canDelete: true } as const;

/**
 * Accounts are not here, they have their own tests (TC-SEC-01 and 02).
 * Webhooks and user groups answer 401 where the other types answer 404.
 */
export const OWNED_TYPES: OwnedType[] = [
  { type: 'budget', ...full, create: createBudget },
  { type: 'budget limit', ...full, create: createBudgetLimit },
  { type: 'category', ...full, create: createCategory },
  { type: 'tag', ...full, create: createTag },
  { type: 'tag addressed by name', ...full, create: createTagByName },
  { type: 'transaction', ...full, create: createOwnedTransaction },
  { type: 'transaction journal', ...full, canChange: false, create: createJournal },
  { type: 'transaction link', ...full, create: createLink },
  {
    type: 'subscription',
    ...full,
    create: (owner) => createSubscription(owner, '/api/v1/subscriptions'),
  },
  { type: 'bill', ...full, create: (owner) => createSubscription(owner, '/api/v1/bills') },
  { type: 'piggy bank', ...full, create: createPiggyBank },
  { type: 'object group', ...full, create: createObjectGroup },
  { type: 'rule group', ...full, create: createRuleGroup },
  { type: 'rule', ...full, create: createRule },
  { type: 'recurrence', ...full, create: createRecurrence },
  { type: 'attachment', ...full, create: createAttachment },
  { type: 'exchange rate', ...full, exclusive: true, create: createExchangeRate },
  {
    type: 'available budget',
    denied: 404,
    canChange: false,
    canDelete: false,
    create: createAvailableBudget,
  },
  { type: 'webhook', ...full, denied: 401, create: createWebhook },
  {
    type: 'user group',
    denied: 401,
    canChange: true,
    canDelete: false,
    ownerRepeats: false,
    create: readUserGroup,
  },
];
