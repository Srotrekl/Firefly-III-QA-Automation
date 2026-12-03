// The asset accounts list (/accounts/asset).
import type { Page } from '@playwright/test';
import { expectNoTour } from './tour';

export class AccountsListPage {
  constructor(private readonly page: Page) {}

  async goto(): Promise<void> {
    await this.page.goto('/accounts/asset');
    await expectNoTour(this.page);
  }

  /** The link of one account, found by its own unique name. */
  accountLink(name: string) {
    return this.page.getByRole('link', { name, exact: true });
  }
}
