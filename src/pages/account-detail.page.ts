// The account detail page (/accounts/show/{id}). A foreign id answers with Firefly III's own
// "page not found" page (not an HTTP redirect), so a test tells the two apart by its heading.
import type { Page } from '@playwright/test';

export class AccountDetailPage {
  constructor(private readonly page: Page) {}

  async goto(accountId: string): Promise<void> {
    await this.page.goto(`/accounts/show/${accountId}`);
  }

  notFoundHeading() {
    return this.page.getByRole('heading', { name: 'Firefly III - 404 Page not found' });
  }
}
