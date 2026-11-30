// Finding transactions again: the history of an account and the search.
import type { APIRequestContext, APIResponse } from '@playwright/test';
import type { Period } from './budgets';
import { successBody } from './responses';
import type { ListResponse, TransactionAttributes } from './types';

export function getAccountHistory(
  api: APIRequestContext,
  accountId: string,
  period: Period,
): Promise<APIResponse> {
  return api.get(`/api/v1/accounts/${accountId}/transactions`, {
    params: { ...period, limit: 100 },
  });
}

/** The descriptions of all splits in a list of transactions, sorted for comparing. */
export async function descriptions(response: APIResponse): Promise<string[]> {
  const body = await successBody<ListResponse<TransactionAttributes>>(response);
  return body.data
    .flatMap((group) => group.attributes.transactions.map((split) => split.description))
    .sort();
}

/**
 * Searches transactions and returns the descriptions of what was found. A test must always
 * limit the query to its own data, e.g. with "description_starts:<prefix>".
 */
export async function searchDescriptions(api: APIRequestContext, query: string): Promise<string[]> {
  const response = await api.get('/api/v1/search/transactions', {
    params: { query, limit: 100 },
  });
  return descriptions(response);
}
