// The sign-in page (/login).
import { expect, type Page } from '@playwright/test';
import { fillAndVerify } from './fill';

export class LoginPage {
  constructor(private readonly page: Page) {}

  async goto(): Promise<void> {
    await this.page.goto('/login');
  }

  async signIn(email: string, password: string): Promise<void> {
    await fillAndVerify(this.page.getByRole('textbox', { name: 'Email address' }), email);
    await fillAndVerify(this.page.getByRole('textbox', { name: 'Password' }), password);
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
