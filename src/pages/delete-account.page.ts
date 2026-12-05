// The account deletion screen (/accounts/delete/{id}). The account-to-move-to select has no
// accessible label (same gap as the amount field, see OQ-03), so it is found by id.
import type { Page } from '@playwright/test';

export class DeleteAccountPage {
  constructor(private readonly page: Page) {}

  async goto(accountId: string): Promise<void> {
    await this.page.goto(`/accounts/delete/${accountId}`);
  }

  async moveTransactionsTo(accountName: string): Promise<void> {
    await this.page.locator('#move_account_before_delete').selectOption({ label: accountName });
  }

  /** The status of the form's own POST answer: 302 on success (see new-account.page.ts). */
  async deletePermanently(): Promise<number> {
    const response = this.page.waitForResponse(
      (candidate) =>
        candidate.url().includes('/accounts/destroy/') && candidate.request().method() === 'POST',
    );
    await this.page.getByRole('button', { name: 'Delete permanently' }).click();
    return (await response).status();
  }
}
