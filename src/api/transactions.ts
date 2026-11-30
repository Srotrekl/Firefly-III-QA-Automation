// Transactions over the REST API. One transaction consists of one or more "splits" (parts).
import type { APIRequestContext, APIResponse } from '@playwright/test';
import { successBody } from './responses';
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
  budget_id?: string;
  category_id?: string;
  category_name?: string;
  bill_id?: string;
  subscription_id?: string;
  tags?: string[];
  foreign_amount?: string;
  foreign_currency_code?: string;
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

/** The amount of the first split, as the answer to "create transaction" reports it. */
export async function savedAmount(response: APIResponse): Promise<string> {
  const body = await successBody<SingleResponse<TransactionAttributes>>(response);
  return body.data.attributes.transactions[0].amount;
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
