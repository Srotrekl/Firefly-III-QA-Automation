// The "create a new asset account" form (/accounts/create/asset).
//
// submit() does not read the flash message the page shows afterwards: sharing one Laravel session
// (which is what a shared storageState file means) between concurrent submits can occasionally mix
// up their flash messages (session.fixtures.ts explains why each worker gets its own session
// instead). A test checks success through the API instead (the account it created exists).
import type { Page } from '@playwright/test';
import { fillAndVerify } from './fill';
import { expectNoTour } from './tour';

export class NewAccountPage {
  constructor(private readonly page: Page) {}

  async goto(): Promise<void> {
    await this.page.goto('/accounts/create/asset');
    await expectNoTour(this.page);
  }

  async fillName(name: string): Promise<void> {
    await fillAndVerify(this.page.getByLabel('Name', { exact: true }), name);
  }

  async fillOpeningBalance(amount: string, date: string): Promise<void> {
    await fillAndVerify(this.page.getByLabel('Opening balance', { exact: true }), amount);
    await fillAndVerify(this.page.getByLabel('Opening balance date'), date);
  }

  /** The status of the form's own POST answer: 302 on success, 200 (the form again) on a refusal. */
  async submit(): Promise<number> {
    const response = this.page.waitForResponse(
      (candidate) =>
        candidate.url().endsWith('/accounts/store') && candidate.request().method() === 'POST',
    );
    await this.page.getByRole('button', { name: 'Store new asset account' }).click();
    return (await response).status();
  }
}
