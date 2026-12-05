// The "forgot password" form (/password/reset). The response text is the same whether or not an
// account exists with the given e-mail, by design (ForgotPasswordController::sendResetLinkEmail()).
import type { Page } from '@playwright/test';

export class ForgotPasswordPage {
  constructor(private readonly page: Page) {}

  async goto(): Promise<void> {
    await this.page.goto('/password/reset');
  }

  async requestReset(email: string): Promise<void> {
    await this.page.getByRole('textbox', { name: 'Email address' }).fill(email);
    await this.page.getByRole('button', { name: 'Reset' }).click();
  }

  response() {
    return this.page.getByText(
      'Thank you. If an account exists with this email address, you will find instructions in your inbox.',
    );
  }
}
