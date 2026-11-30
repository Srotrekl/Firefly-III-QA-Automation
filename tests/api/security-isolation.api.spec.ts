// Data isolation: user B asks for objects of user A by their id (IDOR).
import type { APIRequestContext, APIResponse } from '@playwright/test';
import { deleteAccount, putAccount, readAccount } from '../../src/api/accounts';
import { takeSnapshot } from '../../src/api/snapshot';
import { OWNED_TYPES, writesOfOwner, type WriteAttempt } from '../../src/data/owned-resources';
import { expect, test } from '../../src/fixtures/data.fixtures';
import { toCents } from '../../src/money';

function send(api: APIRequestContext, write: WriteAttempt): Promise<APIResponse> {
  if (write.file !== undefined) {
    return api.post(write.path, {
      data: Buffer.from(write.file),
      headers: { 'Content-Type': 'application/octet-stream' },
    });
  }
  return api[write.method](write.path, { data: write.body });
}

test.describe('Data isolation between users', { tag: ['@regression', '@security'] }, () => {
  test('TC-SEC-01 Another user cannot read my account', async ({ api, apiB, data }) => {
    // Arrange
    const account = await data.accountWithBalance('A');
    const url = `/api/v1/accounts/${account.id}`;
    const addresses = ['', '/transactions', '/attachments', '/piggy-banks'].map(
      (subPath) => `${url}${subPath}`,
    );

    for (const address of addresses) {
      // the owner gets an answer, so the address is right
      expect((await api.get(address)).status(), address).toBe(200);

      // Act
      const response = await apiB.get(address);

      // Assert
      expect.soft(response.status(), address).toBe(404);
      expect.soft(await response.text(), address).not.toContain(data.prefix);
    }
  });

  test('TC-SEC-02 Another user cannot change or delete my account', async ({ api, apiB, data }) => {
    // Arrange
    const account = await data.accountWithBalance('A');

    // Act
    const change = await putAccount(apiB, account.id, { name: data.name('hacked') });
    const removal = await deleteAccount(apiB, account.id);

    // Assert
    expect.soft(change.status()).toBe(404);
    expect.soft(removal.status()).toBe(404);
    const after = await readAccount(api, account.id);
    expect(after.name).toBe(account.name);
    expect(toCents(after.current_balance)).toBe(10000);
  });

  for (const owned of OWNED_TYPES) {
    const { type, denied, canChange, canDelete, create } = owned;
    // "@exclusive" in a title puts the test into the project that runs alone
    const alone = owned.exclusive ? ' @exclusive' : '';

    test(`TC-SEC-09 Another user cannot read my object: ${type}${alone}`, async ({
      api,
      apiB,
      data,
    }) => {
      // Arrange
      const object = await create({ api, data });

      for (const address of [object.url, ...(object.subUrls ?? [])]) {
        expect((await api.get(address)).status(), `owner: ${address}`).toBe(200);

        // Act
        const response = await apiB.get(address);

        // Assert
        expect.soft(response.status(), address).toBe(denied);
        expect.soft(await response.text(), address).not.toContain(data.prefix);
      }
    });

    if (canChange) {
      test(`TC-SEC-10 Another user cannot change my object: ${type}${alone}`, async ({
        api,
        apiB,
        data,
      }) => {
        // Arrange
        const object = await create({ api, data });
        const before = await takeSnapshot(api, object);
        const writes = object.writes ?? [];
        expect(writes.length).toBeGreaterThan(0);

        for (const write of writes) {
          // Act
          const response = await send(apiB, write);

          // Assert
          expect.soft(response.status(), `${write.method} ${write.path}`).toBe(denied);
          expect(await takeSnapshot(api, object), `after ${write.path}`).toEqual(before);
        }

        // the same requests work for the owner, so they were real attempts
        for (const write of writesOfOwner(owned, object)) {
          const own = await send(api, write);
          expect(own.ok(), `owner: ${write.method} ${write.path} ${own.status()}`).toBe(true);
        }
      });
    }

    if (canDelete) {
      test(`TC-SEC-11 Another user cannot delete my object: ${type}${alone}`, async ({
        api,
        apiB,
        data,
      }) => {
        // Arrange
        const object = await create({ api, data });
        const before = await takeSnapshot(api, object);
        const deletes = object.deletes ?? [];
        expect(deletes.length).toBeGreaterThan(0);

        for (const address of deletes) {
          // Act
          const response = await apiB.delete(address);

          // Assert
          expect.soft(response.status(), address).toBe(denied);
          expect(await takeSnapshot(api, object), `after ${address}`).toEqual(before);
        }

        // the owner can delete it, so the attempts were real
        for (const address of deletes) {
          expect((await api.delete(address)).status(), `owner: ${address}`).toBe(204);
        }
      });
    }
  }
});
