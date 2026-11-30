// Accounts over the REST API.
// post/get/put/delete return the raw answer (also for tests that expect a refusal),
// create/read/… expect success and return the data.
import type { APIRequestContext, APIResponse } from '@playwright/test';
import { toCents } from '../money';
import { successBody } from './responses';
import type { AccountAttributes, ListResponse, SingleResponse } from './types';

export interface NewAccount {
  /** optional only so that a test can leave it out on purpose */
  name?: string;
  type: 'asset' | 'expense' | 'revenue';
  account_role?: 'defaultAsset';
  iban?: string;
  opening_balance?: string;
  opening_balance_date?: string;
}

export type Account = AccountAttributes & { id: string };

function toAccount(data: SingleResponse<AccountAttributes>['data']): Account {
  return { id: data.id, ...data.attributes };
}

export function postAccount(api: APIRequestContext, account: NewAccount): Promise<APIResponse> {
  return api.post('/api/v1/accounts', { data: account });
}

export async function createAccount(api: APIRequestContext, account: NewAccount): Promise<Account> {
  const body = await successBody<SingleResponse<AccountAttributes>>(
    await postAccount(api, account),
  );
  return toAccount(body.data);
}

/** With "date" (YYYY-MM-DD) the balance is the one at the end of that day. */
export async function readAccount(
  api: APIRequestContext,
  id: string,
  date?: string,
): Promise<Account> {
  const response = await api.get(`/api/v1/accounts/${id}`, { params: date ? { date } : {} });
  const body = await successBody<SingleResponse<AccountAttributes>>(response);
  return toAccount(body.data);
}

export function putAccount(
  api: APIRequestContext,
  id: string,
  changes: Partial<NewAccount>,
): Promise<APIResponse> {
  return api.put(`/api/v1/accounts/${id}`, { data: changes });
}

export function deleteAccount(api: APIRequestContext, id: string): Promise<APIResponse> {
  return api.delete(`/api/v1/accounts/${id}`);
}

export async function balanceInCents(
  api: APIRequestContext,
  id: string,
  date?: string,
): Promise<number> {
  return toCents((await readAccount(api, id, date)).current_balance);
}

export interface AccountName {
  id: string;
  name: string;
  /** a readable type: "Asset account", "Expense account", … */
  type: string;
}

/**
 * Active accounts whose name contains the text, without the hidden "initial balance" accounts.
 * The clean-up uses this instead of searchAccounts, which can answer 500 when nothing matches
 * while other accounts are being deleted (finding F-001).
 */
export async function autocompleteAccounts(
  api: APIRequestContext,
  text: string,
): Promise<AccountName[]> {
  const response = await api.get('/api/v1/autocomplete/accounts', {
    params: { query: text, limit: 100 },
  });
  return successBody<AccountName[]>(response);
}

/**
 * All accounts of every type whose name contains the text.
 * Expect at least one match, see finding F-001.
 */
export async function searchAccounts(api: APIRequestContext, text: string): Promise<Account[]> {
  const response = await api.get('/api/v1/search/accounts', {
    params: { field: 'name', type: 'all', query: text, limit: 100 },
  });
  const body = await successBody<ListResponse<AccountAttributes>>(response);
  return body.data.map(toAccount);
}
