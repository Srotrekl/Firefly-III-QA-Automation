// The "create new withdrawal / transfer" form (/transactions/create/{type}).
// The account, budget and category fields are autocomplete comboboxes without a label or a stable
// accessible name (OQ-03); getByPlaceholder is the closest the page offers to a semantic locator.
// Only the amount field has neither a label nor a placeholder, so it needs a raw id selector.
//
// submit() does not read the flash message the page shows afterwards: sharing one Laravel session
// (which is what a shared storageState file means) between concurrent submits can occasionally mix
// up their flash messages (session.fixtures.ts explains why each worker gets its own session
// instead). A test checks success through the API instead (the transaction it created exists).
import { expect, type Locator, type Page } from '@playwright/test';
import type { SingleResponse, TransactionAttributes } from '../api/types';
import { fillAndVerify } from './fill';
import { expectNoTour } from './tour';

export type TransactionType = 'withdrawal' | 'deposit' | 'transfer';

export class NewTransactionPage {
  constructor(private readonly page: Page) {}

  async goto(type: TransactionType): Promise<void> {
    await this.page.goto(`/transactions/create/${type}`);
    await expectNoTour(this.page);
  }

  async fillDescription(description: string): Promise<void> {
    await fillAndVerify(this.page.getByPlaceholder('Description'), description);
  }

  /** Types the account name and picks the matching suggestion from the autocomplete menu. */
  async pickSourceAccount(name: string): Promise<void> {
    await this.pickSuggestion(this.page.getByPlaceholder('Source account'), name);
  }

  async pickDestinationAccount(name: string): Promise<void> {
    await this.pickSuggestion(this.page.getByPlaceholder('Destination account'), name);
  }

  /** Destination accounts that do not exist yet (expense/revenue) are typed, not picked. */
  async typeDestinationAccount(name: string): Promise<void> {
    await fillAndVerify(this.page.getByPlaceholder('Destination account'), name);
  }

  private async pickSuggestion(field: Locator, name: string): Promise<void> {
    const suggestion = this.page.getByRole('menuitem', { name }).first();
    // the menu opens and closes again on its own in well under a second once the account search
    // answers (seen in a trace of a failure: the field already held the typed text, but no menu was
    // left in the DOM), so a 15s wait for it can still lose the race under load; re-typing the field
    // re-opens the menu, so retrying the fill (not just the click) is what makes this reliable
    await expect(async () => {
      await field.fill('');
      await field.fill(name);
      await expect(suggestion).toBeVisible({ timeout: 2000 });
    }).toPass({ timeout: 20_000 });
    await expect(async () => {
      await suggestion.click({ timeout: 2000 });
    }).toPass({ timeout: 10_000 });
  }

  async fillAmount(amount: string): Promise<void> {
    // CSS id selector: the amount field has no label or placeholder (OQ-03); its id is stable
    // (set by the application's own form script)
    await fillAndVerify(this.page.locator('#amount_0'), amount);
  }

  /** The status of the transactions API call the form itself makes: 200 on success, 422 on a refusal. */
  async submit(): Promise<number> {
    const { status } = await this.submitAndGetId();
    return status;
  }

  /**
   * Like submit(), but also returns the id of the created transaction group (for a DB/E2E test).
   * The form navigates away on its own right after this response arrives; by the time any
   * after-the-fact read of the response (waitForResponse, or even the "response" event's own
   * candidate.json(), which is itself an async CDP round trip) gets to the body, the page has often
   * already moved past that navigation and the body is gone ("No resource with given identifier
   * found"). Routing the request instead lets this read the raw body synchronously, inside the
   * handler that is itself responsible for letting the response continue to the page.
   *
   * This only observes: route.fetch() makes the real request (no mocking), and route.fulfill()
   * is given the real response object with no field of it overridden, so status, headers and body
   * all reach the page exactly as the server sent them — the handler is read-only, not a stand-in.
   * The route pattern matches "/api/v1/transactions" requests of any method, because Playwright's
   * route glob cannot filter by method on its own; the GET the page itself makes to load this form
   * is matched too, which is why the method is checked and anything that is not this POST is sent
   * on unchanged via route.fallback() without being touched here at all.
   */
  async submitAndGetId(): Promise<{ status: number; id: string }> {
    const captured: { status: number; body: SingleResponse<TransactionAttributes> | null }[] = [];
    await this.page.route('**/api/v1/transactions', async (route) => {
      if (route.request().method() !== 'POST') {
        await route.fallback();
        return;
      }
      const response = await route.fetch();
      const status = response.status();
      const body =
        status === 200 ? ((await response.json()) as SingleResponse<TransactionAttributes>) : null;
      captured.push({ status, body });
      await route.fulfill({ response });
    });
    try {
      await this.page.getByRole('button', { name: 'Submit' }).click();
      await expect(() => expect(captured).toHaveLength(1)).toPass({ timeout: 10_000 });
    } finally {
      await this.page.unroute('**/api/v1/transactions');
    }
    const { status, body } = captured[0];
    return { status, id: body?.data.id ?? '' };
  }
}
