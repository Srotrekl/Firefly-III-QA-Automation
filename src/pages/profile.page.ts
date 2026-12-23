// The profile page (/profile) and the pages behind its links.
import { expect, type Page } from '@playwright/test';
import { fillAndVerify } from './fill';

export class ProfilePage {
  constructor(private readonly page: Page) {}

  /** "Logout all other sessions": asks for the current password, then ends every other session. */
  async logoutOtherSessions(password: string): Promise<void> {
    await this.page.goto('/profile');
    await this.page.getByRole('link', { name: 'Logout all other sessions' }).click();
    await fillAndVerify(this.page.getByLabel('Current password'), password);
    await this.page.getByRole('button', { name: 'Logout all other sessions' }).click();
    await expect(this.page).not.toHaveURL(/logout-others$/);
  }

  /** The confirmation that Firefly III shows after the other sessions were logged out. */
  successMessage() {
    return this.page.getByText('All your other sessions have been logged out.');
  }
}
