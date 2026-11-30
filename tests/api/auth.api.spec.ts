import { autocompleteAccounts } from '../../src/api/accounts';
import { apiHeaders } from '../../src/api/headers';
import { expect, test } from '../../src/fixtures/data.fixtures';

test.describe('Authentication API', { tag: ['@regression', '@security'] }, () => {
  test('TC-AUTH-01 API with an invalid token returns 401', async ({ anonymousApi }) => {
    // Act
    const response = await anonymousApi.get('/api/v1/accounts', {
      headers: apiHeaders('abc.def.ghi'),
      maxRedirects: 0,
    });

    // Assert
    expect(response.status()).toBe(401);
  });

  test('TC-AUTH-02 API without a token cannot create an account', async ({
    api,
    anonymousApi,
    data,
  }) => {
    // Arrange
    const name = data.name('anonymous');

    // Act
    const response = await anonymousApi.post('/api/v1/accounts', {
      data: { name, type: 'asset', account_role: 'defaultAsset' },
      maxRedirects: 0,
    });
    await data.deleteLaterIfCreated(response);

    // Assert
    expect(response.status()).toBe(401);
    expect(await autocompleteAccounts(api, name)).toEqual([]);
  });
});
