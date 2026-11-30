// Budgets over the REST API. A budget gets an amount ("limit") for a period.
import type { APIRequestContext, APIResponse } from '@playwright/test';
import { toCents } from '../money';
import { successBody } from './responses';
import type { BudgetAttributes, SingleResponse } from './types';

/** Both days are included, written as YYYY-MM-DD. */
export interface Period {
  start: string;
  end: string;
}

export function postBudget(api: APIRequestContext, name?: string): Promise<APIResponse> {
  return api.post('/api/v1/budgets', { data: { name } });
}

export function postBudgetLimit(
  api: APIRequestContext,
  budgetId: string,
  period: Period,
  amount: string,
  currencyCode?: string,
): Promise<APIResponse> {
  return api.post(`/api/v1/budgets/${budgetId}/limits`, {
    data: { ...period, amount, currency_code: currencyCode },
  });
}

/**
 * How much was spent from the budget in the period, per currency, in cents.
 * Spending is a negative number; a currency without any spending is missing.
 */
export async function spentInCents(
  api: APIRequestContext,
  budgetId: string,
  period: Period,
): Promise<Record<string, number>> {
  const response = await api.get(`/api/v1/budgets/${budgetId}`, { params: { ...period } });
  const body = await successBody<SingleResponse<BudgetAttributes>>(response);
  return Object.fromEntries(
    body.data.attributes.spent.map((entry) => [entry.currency_code, toCents(entry.sum)]),
  );
}

/** Makes a currency usable for the user. Safe to repeat. */
export function enableCurrency(api: APIRequestContext, code: string): Promise<APIResponse> {
  return api.post(`/api/v1/currencies/${code}/enable`);
}
