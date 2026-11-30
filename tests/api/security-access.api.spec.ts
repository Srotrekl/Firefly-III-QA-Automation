// Who gets in at all: administration, tokens and what error answers give away.
import type { APIRequestContext, APIResponse } from '@playwright/test';
import { apiHeaders } from '../../src/api/headers';
import { isRegistrationClosed } from '../../src/api/configuration';
import { listUsers, readCurrentUser } from '../../src/api/users';
import { readSavedToken } from '../../src/auth-files';
import { FORGED_TOKENS } from '../../src/data/forged-tokens';
import { internalDetails } from '../../src/data/leaks';
import { env } from '../../src/env';
import { expect, test } from '../../src/fixtures/data.fixtures';

interface Ids {
  a: string;
  b: string;
  /** an e-mail address that no user has */
  newEmail: string;
}

/** Administration of the whole installation. Only the owner (the first user) may do it. */
const OWNER_ONLY: {
  label: string;
  send: (apiB: APIRequestContext, ids: Ids) => Promise<APIResponse>;
}[] = [
  { label: 'list all users', send: (apiB) => apiB.get('/api/v1/users') },
  { label: 'read the owner', send: (apiB, { a }) => apiB.get(`/api/v1/users/${a}`) },
  {
    label: 'block the owner',
    send: (apiB, { a }) => apiB.put(`/api/v1/users/${a}`, { data: { blocked: true } }),
  },
  { label: 'delete the owner', send: (apiB, { a }) => apiB.delete(`/api/v1/users/${a}`) },
  {
    label: 'make itself the owner',
    send: (apiB, { b }) => apiB.put(`/api/v1/users/${b}`, { data: { role: 'owner' } }),
  },
  {
    label: 'create a user',
    send: (apiB, { newEmail }) => apiB.post('/api/v1/users', { data: { email: newEmail } }),
  },
  {
    label: 'open the registration',
    send: (apiB) =>
      apiB.put('/api/v1/configuration/configuration.single_user_mode', {
        data: { value: false },
      }),
  },
];

interface Clients {
  api: APIRequestContext;
  apiB: APIRequestContext;
  anonymousApi: APIRequestContext;
  /** an account of user A */
  accountId: string;
}

/** One request for every kind of error answer that we can cause. */
const ERROR_ANSWERS: {
  label: string;
  status: number;
  send: (clients: Clients) => Promise<APIResponse>;
}[] = [
  {
    label: 'no token',
    status: 401,
    send: ({ anonymousApi }) => anonymousApi.get('/api/v1/accounts'),
  },
  {
    label: 'damaged token',
    status: 401,
    send: ({ anonymousApi }) =>
      anonymousApi.get('/api/v1/accounts', { headers: apiHeaders('abc.def.ghi') }),
  },
  {
    label: 'administration without the right',
    status: 401,
    send: ({ apiB }) => apiB.get('/api/v1/users'),
  },
  {
    label: 'missing object',
    status: 404,
    send: ({ apiB }) => apiB.get('/api/v1/accounts/999999999'),
  },
  {
    label: 'object of another user',
    status: 404,
    send: ({ apiB, accountId }) => apiB.get(`/api/v1/accounts/${accountId}`),
  },
  { label: 'unknown address', status: 404, send: ({ api }) => api.get('/api/v1/does-not-exist') },
  {
    label: 'file download of a missing attachment',
    status: 404,
    send: ({ api }) => api.get('/api/v1/attachments/999999999/download'),
  },
  { label: 'method not allowed', status: 405, send: ({ api }) => api.delete('/api/v1/about') },
  {
    label: 'unsupported format',
    status: 406,
    send: ({ api }) => api.get('/api/v1/about', { headers: { Accept: 'text/csv' } }),
  },
  {
    label: 'invalid field',
    status: 422,
    send: ({ api }) => api.post('/api/v1/accounts', { data: { type: 'asset' } }),
  },
  {
    label: 'broken JSON',
    status: 422,
    send: ({ api }) => api.post('/api/v1/categories', { data: Buffer.from('{broken') }),
  },
  {
    label: 'server error: missing method (finding F-006)',
    status: 500,
    send: ({ api }) => api.get('/api/v1/currencies/EUR/cer'),
  },
  {
    label: 'server error: invalid characters (finding F-007)',
    status: 500,
    send: ({ api }) => api.get('/api/v1/autocomplete/categories?query=%ff%fe'),
  },
];

test.describe('Access control', { tag: ['@regression', '@security'] }, () => {
  for (const { label, send } of OWNER_ONLY) {
    test(`TC-SEC-22 A regular user cannot administer the installation: ${label}`, async ({
      api,
      apiB,
      data,
    }) => {
      // Arrange
      const ownerBefore = await readCurrentUser(api);
      const regularBefore = await readCurrentUser(apiB);
      const ids = {
        a: ownerBefore.id,
        b: regularBefore.id,
        newEmail: `${data.name('user')}@example.com`,
      };

      // Act
      const response = await send(apiB, ids);

      // Assert
      expect(response.status()).toBe(401);
      expect(await response.text()).not.toContain(env.users.a.email);
      expect(await readCurrentUser(api)).toEqual(ownerBefore);
      expect(await readCurrentUser(apiB)).toEqual(regularBefore);
      expect((await listUsers(api)).map((user) => user.email)).not.toContain(ids.newEmail);
      expect(await isRegistrationClosed(api)).toBe(true);
    });
  }

  for (const { label, make } of FORGED_TOKENS) {
    test(`TC-SEC-23 A damaged or forged token is rejected: ${label}`, async ({
      api,
      anonymousApi,
    }) => {
      // Arrange: the real token works, so only the damage can be the reason for a refusal
      const realToken = readSavedToken('b')!;
      const ownerId = (await readCurrentUser(api)).id;
      const withToken = (token: string) =>
        anonymousApi.get('/api/v1/about/user', { headers: apiHeaders(token), maxRedirects: 0 });
      expect((await withToken(realToken)).status()).toBe(200);
      const forged = make(realToken, ownerId);

      // Act: an empty token still sends the "Authorization" header
      const response = await anonymousApi.get('/api/v1/about/user', {
        headers: { ...apiHeaders(), Authorization: `Bearer ${forged}` },
        maxRedirects: 0,
      });

      // Assert
      expect(response.status()).toBe(401);
      expect(await response.text()).not.toContain('@example.com');
    });
  }

  test('TC-SEC-24 A revoked token stops working', async ({
    anonymousApi,
    apiB,
    dataB,
    tokensOf,
  }) => {
    // Arrange
    const tokens = await tokensOf('b');
    const token = await tokens.create(dataB.name('revoke'));
    const useToken = () =>
      anonymousApi.get('/api/v1/about/user', {
        headers: apiHeaders(token.secret),
        maxRedirects: 0,
      });
    expect((await useToken()).status()).toBe(200);

    // Act
    const revocation = await tokens.revoke(token.id);

    // Assert
    expect(revocation.status()).toBe(204);
    expect((await useToken()).status()).toBe(401);
    // only the revoked token is affected
    expect((await apiB.get('/api/v1/about/user')).status()).toBe(200);
  });

  test('TC-SEC-25 Another user cannot revoke my token', async ({
    anonymousApi,
    data,
    tokensOf,
  }) => {
    // Arrange
    const mine = await tokensOf('a');
    const theirs = await tokensOf('b');
    const token = await mine.create(data.name('keep'));

    // Act
    const response = await theirs.revoke(token.id);

    // Assert
    expect(response.status()).toBe(404);
    const stillWorks = await anonymousApi.get('/api/v1/about/user', {
      headers: apiHeaders(token.secret),
    });
    expect(stillWorks.status()).toBe(200);
    // clean up; this also shows that the id was right
    expect((await mine.revoke(token.id)).status()).toBe(204);
  });

  for (const { label, status, send } of ERROR_ANSWERS) {
    test(`TC-SEC-26 An error answer reveals no internal details: ${label}`, async ({
      api,
      apiB,
      anonymousApi,
      data,
    }) => {
      // Arrange
      const accountId = (await data.assetAccount('A')).id;

      // Act
      const response = await send({ api, apiB, anonymousApi, accountId });

      // Assert
      expect(response.status()).toBe(status);
      const body = await response.text();
      expect(internalDetails(body)).toEqual([]);
      expect(body).not.toContain(data.prefix);
    });
  }
});
