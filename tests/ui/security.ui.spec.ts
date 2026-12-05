// Data isolation in the UI (REQ-SEC-01), the same requirement the API tests in
// tests/api/security-*.api.spec.ts cover for the API. "page" is logged in as user A, who owns the
// data; "pageB" (src/fixtures/ui.fixtures.ts) is a second browser context logged in as user B.
import { test, expect } from '../../src/fixtures/ui.fixtures';
import { AccountDetailPage } from '../../src/pages/account-detail.page';
import { AccountsListPage } from '../../src/pages/accounts-list.page';

test.describe('Data isolation', { tag: ['@regression', '@security'] }, () => {
  test("TC-SEC-29 Another user's account list in the UI contains none of my data", async ({
    page,
    pageB,
    data,
  }) => {
    // Arrange
    const account = await data.assetAccount('mine');
    const ownList = new AccountsListPage(page);
    const otherList = new AccountsListPage(pageB);

    // Act
    await ownList.goto();
    await otherList.goto();

    // Assert: a positive control first, so a missing link does not just mean a wrong address
    await expect(ownList.accountLink(account.name)).toBeVisible();
    await expect(otherList.accountLink(account.name)).toHaveCount(0);
  });

  test('TC-SEC-30 Direct URL to my account shows "not found" to another user', async ({
    page,
    pageB,
    data,
  }) => {
    // Arrange
    const account = await data.assetAccount('mine');
    const ownDetail = new AccountDetailPage(page);
    const otherDetail = new AccountDetailPage(pageB);

    // Act
    await ownDetail.goto(account.id);
    await otherDetail.goto(account.id);

    // Assert: a positive control first, so a missing heading does not just mean a wrong address
    await expect(ownDetail.notFoundHeading()).toHaveCount(0);
    await expect(otherDetail.notFoundHeading()).toBeVisible();
    await expect(pageB.getByText(account.name)).toHaveCount(0);
  });
});
