// Transactions over the REST API. One transaction consists of one or more "splits" (parts).
import { expect, type APIRequestContext, type APIResponse } from '@playwright/test';
import { expectValidationError, successBody } from './responses';
import type { SingleResponse, TransactionAttributes } from './types';

export interface NewSplit {
  type: 'withdrawal' | 'deposit' | 'transfer';
  date: string;
  amount: string;
  description: string;
  /** an account is given by its id, or by a name (a new expense/revenue account is created) */
  source_id?: string;
  source_name?: string;
  destination_id?: string;
  destination_name?: string;
}

/** "groupTitle" is needed when there is more than one split. */
export function postTransaction(
  api: APIRequestContext,
  splits: NewSplit[],
  groupTitle?: string,
): Promise<APIResponse> {
  return api.post('/api/v1/transactions', {
    data: {
      // tests may create identical transactions, that must not be refused
      error_if_duplicate_hash: false,
      group_title: groupTitle,
      transactions: splits,
    },
  });
}

/** Creates a transaction with one split and returns its id. */
export async function createTransaction(api: APIRequestContext, split: NewSplit): Promise<string> {
  const response = await postTransaction(api, [split]);
  const body = await successBody<SingleResponse<TransactionAttributes>>(response);
  return body.data.id;
}

export function getTransaction(api: APIRequestContext, id: string): Promise<APIResponse> {
  return api.get(`/api/v1/transactions/${id}`);
}

/**
 * For an unusual amount two answers are acceptable: it is refused (422 on the amount), or it is
 * saved with exactly the value that was sent. A server error or another saved value fails.
 * "comparable" says how two amounts are compared, for example toCents.
 * Returns true when the transaction was saved.
 */
export async function expectRefusedOrSavedExactly(
  api: APIRequestContext,
  response: APIResponse,
  sentAmount: string,
  comparable: (amount: string) => number | string,
): Promise<boolean> {
  if (response.status() === 422) {
    await expectValidationError(response, 'transactions.0.amount');
    return false;
  }
  const created = await successBody<SingleResponse<TransactionAttributes>>(response);
  // read it again: what counts is the stored value
  const saved = await successBody<SingleResponse<TransactionAttributes>>(
    await getTransaction(api, created.data.id),
  );
  expect(comparable(saved.data.attributes.transactions[0].amount)).toBe(comparable(sentAmount));
  return true;
}

/** Changes a transaction with one split. */
export function putTransaction(
  api: APIRequestContext,
  id: string,
  changes: Partial<NewSplit>,
): Promise<APIResponse> {
  return api.put(`/api/v1/transactions/${id}`, { data: { transactions: [changes] } });
}

export function deleteTransaction(api: APIRequestContext, id: string): Promise<APIResponse> {
  return api.delete(`/api/v1/transactions/${id}`);
}
