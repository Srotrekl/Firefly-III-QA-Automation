import { expect, test } from '@playwright/test';

test.describe('UI smoke', { tag: '@smoke', lock: 'ui-browser-exclusive' }, () => {
  test('TC-SMK-03 Logged-in user sees the dashboard', async ({ page }) => {
    // Act: the browser is already logged in (storageState from the global setup)
    await page.goto('/');

    // Assert
    await expect(page).toHaveURL('/');
    await expect(page).toHaveTitle(/What's playing\?/);
    await expect(page.getByRole('link', { name: 'Net worth' })).toBeVisible();
  });
});
