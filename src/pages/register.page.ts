// The registration page (/register). When registration is closed, Firefly III renders a generic
// error page instead of a form (same "errors.error" view as other blocked pages, see OQ-03).
import { expect, type Page } from '@playwright/test';

export class RegisterPage {
  constructor(private readonly page: Page) {}

  async goto(): Promise<void> {
    await this.page.goto('/register');
  }

  form() {
    return this.page.getByRole('textbox', { name: 'Email address' });
  }

  async expectClosed(): Promise<void> {
    await expect(this.page.getByText('Registration is currently not available.')).toBeVisible();
  }

  async expectFormVisible(): Promise<void> {
    await expect(this.form()).toBeVisible();
  }
}
