// Two-factor authentication: switching it on (/mfa/index) and the code prompt after a sign-in.
// While a session has not entered its code, Firefly III shows the prompt in place of every page
// (the address stays the same), so a test checks for the prompt and for the missing application.
import { expect, type Page } from '@playwright/test';
import { fillAndVerify } from './fill';

export class MfaPage {
  constructor(private readonly page: Page) {}

  async startEnabling(): Promise<void> {
    await this.page.goto('/mfa/index');
    await this.page.getByRole('link', { name: 'Enable multi-factor authentication' }).click();
  }

  /**
   * The secret that the page shows next to its QR code. It is returned, never written anywhere:
   * the callers keep it in a variable and must not put it into a message, a step name or a file.
   */
  async readSecret(): Promise<string> {
    return (await this.page.locator('code').first().innerText()).trim();
  }

  async confirm(password: string, code: string): Promise<void> {
    await fillAndVerify(this.page.getByLabel('Password'), password);
    await fillAndVerify(this.page.getByLabel('Code'), code);
    await this.page.getByRole('button', { name: 'Save settings' }).click();
  }

  codePrompt() {
    return this.page.getByText('please enter your two factor authentication code');
  }

  async submitCode(code: string): Promise<void> {
    // the field has no label: it is the only field that belongs to this prompt
    await fillAndVerify(this.page.locator('input[name="one_time_password"]'), code);
    await this.page.getByRole('button', { name: 'Authenticate' }).click();
  }

  async expectPrompt(): Promise<void> {
    await expect(this.codePrompt()).toBeVisible();
  }
}
