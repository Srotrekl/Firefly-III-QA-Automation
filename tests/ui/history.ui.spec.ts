import { createTransaction } from '../../src/api/transactions';
import { test, expect } from '../../src/fixtures/data.fixtures';
import { SearchPage } from '../../src/pages/search.page';

test.describe('Search', { tag: ['@regression'], lock: 'ui-browser-exclusive' }, () => {
  test('TC-HIS-12 Search in the UI finds a transaction by its description', async ({
    page,
    api,
    data,
  }) => {
    // Arrange
    const source = await data.accountWithBalance('source', '100');
    const coffee = data.name('coffee');
    const bakery = data.name('bakery');
    await createTransaction(api, data.withdrawal(source, '5', { description: coffee }));
    await createTransaction(api, data.withdrawal(source, '5', { description: bakery }));
    const search = new SearchPage(page);

    // Act
    await search.goto(coffee);

    // Assert
    await expect(search.resultLink(coffee)).toBeVisible();
    await expect(search.resultLink(bakery)).toHaveCount(0);
  });
});
