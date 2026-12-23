// The registration page (/register). When registration is closed, Firefly III renders a generic
// error page instead of a form (same "errors.error" view as other blocked pages, see OQ-03).
import { expect, type Page } from '@playwright/test';
import { fillAndVerify } from './fill';

export class RegisterPage {
  constructor(private readonly page: Page) {}

  async goto(): Promise<void> {
    await this.page.goto('/register');
  }

  form() {
    return this.page.getByRole('textbox', { name: 'Email address' });
  }

  passwordField() {
    return this.page.getByRole('textbox', { name: 'Password', exact: true });
  }

  async fillForm(email: string, password: string): Promise<void> {
    await fillAndVerify(this.form(), email);
    await fillAndVerify(this.passwordField(), password);
    await fillAndVerify(this.page.getByRole('textbox', { name: 'Password (again)' }), password);
  }

  async submit(): Promise<void> {
    await this.page.getByRole('button', { name: 'Register' }).click();
  }

  /** The anti-forgery token of the form, for a request that skips the browser's own checks. */
  async csrfToken(): Promise<string> {
    return this.page.locator('input[name="_token"]').first().inputValue();
  }

  /**
   * Until the first-time setup is finished, "/" redirects to /new-user and Firefly III asks for a
   * first bank account. The default currency (EUR) is kept.
   */
  async completeFirstTimeSetup(): Promise<void> {
    await this.page.goto('/');
    await expect(this.page).toHaveURL(/\/new-user$/);
    await this.page.getByRole('textbox', { name: 'Bank name' }).fill('QA Setup Bank C');
    await this.page.getByRole('spinbutton').first().fill('0');
    await this.page.getByRole('button', { name: 'Submit' }).click();
    await expect(this.page).not.toHaveURL(/\/new-user$/);
  }

  async expectClosed(): Promise<void> {
    await expect(this.page.getByText('Registration is currently not available.')).toBeVisible();
  }

  async expectFormVisible(): Promise<void> {
    await expect(this.form()).toBeVisible();
  }
}
