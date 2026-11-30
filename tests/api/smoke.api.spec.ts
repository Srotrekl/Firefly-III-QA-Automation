import type { AboutResponse } from '../../src/api/types';
import { expect, test } from '../../src/fixtures/api.fixtures';
import { pinnedFireflyVersion } from '../../src/pinned-version';

test.describe('API smoke', { tag: '@smoke' }, () => {
  test('TC-SMK-01 API /api/v1/about returns 200 and the pinned version', async ({ api }) => {
    // Arrange
    const expectedVersion = pinnedFireflyVersion();

    // Act
    const response = await api.get('/api/v1/about');

    // Assert
    expect(response.status()).toBe(200);
    const body = (await response.json()) as AboutResponse;
    expect(body.data.version).toBe(expectedVersion);
  });

  test('TC-SMK-02 API without a token returns 401', async ({ anonymousApi }) => {
    // Act
    const response = await anonymousApi.get('/api/v1/about');

    // Assert
    expect(response.status()).toBe(401);
  });
});
