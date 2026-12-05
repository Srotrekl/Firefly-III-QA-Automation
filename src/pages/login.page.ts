// The sign-in page (/login).
import { expect, type Page } from '@playwright/test';

export class LoginPage {
  constructor(private readonly page: Page) {}

  async goto(): Promise<void> {
    await this.page.goto('/login');
  }

  async signIn(email: string, password: string): Promise<void> {
    await this.page.getByRole('textbox', { name: 'Email address' }).fill(email);
    await this.page.getByRole('textbox', { name: 'Password' }).fill(password);
    await this.page.getByRole('button', { name: 'Sign in' }).click();
  }

  /** The alert box shown after a refused sign-in attempt. */
  errorAlert() {
    return this.page.getByRole('alert');
  }

  async expectSignedIn(): Promise<void> {
    await expect(this.page).toHaveURL('/');
    await expect(this.page.getByRole('link', { name: 'Net worth' })).toBeVisible();
  }
}
