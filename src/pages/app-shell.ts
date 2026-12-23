// Tells whether a page is the application (signed in) and not a login page or a code prompt.
// The accessible name of a menu link starts with its icon glyph, hence the pattern.
import { expect, type Page } from '@playwright/test';

function menu(page: Page) {
  return page.getByRole('link', { name: /^\W*Budgets$/ }).first();
}

export async function expectApplication(page: Page, address: string): Promise<void> {
  await page.goto(address);
  await expect(menu(page)).toBeVisible();
}

export async function expectNoApplication(page: Page, address: string): Promise<void> {
  await page.goto(address);
  await expect(menu(page)).toHaveCount(0);
}

/**
 * The "Logout" link of the menu. In Firefox, click() never returns here: the link runs a script
 * that submits the logout form, and Playwright keeps waiting for a navigation that it has already
 * seen. So the click does not wait, and the arrival at the login page is awaited explicitly.
 */
export async function signOut(page: Page): Promise<void> {
  await page
    .getByRole('link', { name: /^\W*Logout$/ })
    .first()
    .click({ noWaitAfter: true });
  await expect(page).toHaveURL(/\/login$/);
}
