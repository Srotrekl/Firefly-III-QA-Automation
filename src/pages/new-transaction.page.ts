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
import { expectNoTour } from './tour';

export type TransactionType = 'withdrawal' | 'deposit' | 'transfer';

export class NewTransactionPage {
  constructor(private readonly page: Page) {}

  async goto(type: TransactionType): Promise<void> {
    await this.page.goto(`/transactions/create/${type}`);
    await expectNoTour(this.page);
  }

  async fillDescription(description: string): Promise<void> {
    await this.page.getByPlaceholder('Description').fill(description);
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
    await this.page.getByPlaceholder('Destination account').fill(name);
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
    await this.page.locator('#amount_0').fill(amount);
  }

  /** The status of the transactions API call the form itself makes: 200 on success, 422 on a refusal. */
  async submit(): Promise<number> {
    const response = this.page.waitForResponse(
      (candidate) =>
        candidate.url().includes('/api/v1/transactions') && candidate.request().method() === 'POST',
    );
    await this.page.getByRole('button', { name: 'Submit' }).click();
    return (await response).status();
  }
}
