// The transaction deletion screen (/transactions/delete/{transactionGroupId}).
import type { Page } from '@playwright/test';

export class DeleteTransactionPage {
  constructor(private readonly page: Page) {}

  async goto(transactionGroupId: string): Promise<void> {
    await this.page.goto(`/transactions/delete/${transactionGroupId}`);
  }

  /** The status of the form's own POST answer: 302 on success (see delete-account.page.ts). */
  async deletePermanently(): Promise<number> {
    const response = this.page.waitForResponse(
      (candidate) =>
        candidate.url().includes('/transactions/destroy/') &&
        candidate.request().method() === 'POST',
    );
    await this.page.getByRole('button', { name: 'Delete permanently' }).click();
    return (await response).status();
  }
}
