// User preferences over the REST API.
import type { APIRequestContext } from '@playwright/test';
import { expectStatus } from './responses';

/**
 * Marks the first-time "Shepherd" tour as already seen for one page (RequestInformation::hasSeenDemo
 * in the application), so it never appears during a test. The key format (shown_demo_<page>_<object
 * type>) and the route/objectType pairs that have a tour are read from the application's own source
 * (routes/web.php, config/intro.php), not guessed.
 */
export async function markTourAsSeen(api: APIRequestContext, key: string): Promise<void> {
  const response = await api.post('/api/v1/preferences', { data: { name: key, data: true } });
  await expectStatus(response, 200);
}

/** Every page a UI test visits that the application might still show a first-time tour on. */
export const tourSeenPreferenceKeys: readonly string[] = [
  'shown_demo_index',
  'shown_demo_accounts_index_asset',
  'shown_demo_accounts_create_asset',
  'shown_demo_transactions_create_withdrawal',
  'shown_demo_transactions_create_deposit',
  'shown_demo_transactions_create_transfer',
];
