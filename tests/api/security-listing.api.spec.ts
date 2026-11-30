// Data isolation: lists, search, autocomplete and reports of user B show nothing of user A.
// Every test first checks that user A does find the data with the same request.
import type { APIRequestContext } from '@playwright/test';
import { listResources, ownUserGroupId } from '../../src/api/resources';
import {
  AUTOCOMPLETES,
  CHARTS,
  EXPORTS,
  exportPath,
  INSIGHTS,
  LISTS,
  SEARCHES,
} from '../../src/data/cross-user-requests';
import { OWNED_TYPES } from '../../src/data/owned-resources';
import { createWorld, type World } from '../../src/data/owned-world';
import { bodyWithoutLinks } from '../../src/data/leaks';
import { expect, test } from '../../src/fixtures/data.fixtures';

/** Sends a GET request and returns the status and the body without the repeated question. */
async function ask(api: APIRequestContext, path: string) {
  const response = await api.get(`/api/v1/${path}`);
  return { status: response.status(), body: bodyWithoutLinks(await response.text()) };
}

const withParameter = (path: string, parameter: string) =>
  `${path}${path.includes('?') ? '&' : '?'}${parameter}`;

/** What proves that a list shows A's data: the id of A's object, or A's names. */
function markerOfOwner(type: string | undefined, world: World, prefix: string): string {
  return type ? `"id":"${world.ids.get(type)}"` : prefix;
}

test.describe('Lists of another user', { tag: ['@regression', '@security'] }, () => {
  // every test creates one object of every type first
  test.slow();
  // one after another: many transactions created at the same moment can deadlock (finding F-002)
  test.describe.configure({ mode: 'default' });

  test('TC-SEC-12 Lists of another user contain none of my data', async ({ api, apiB, data }) => {
    // Arrange
    const world = await createWorld({ api, data });

    for (const { path, type } of LISTS) {
      await test.step(path, async () => {
        const full = withParameter(path, 'limit=500');
        const own = await ask(api, full);
        expect(own.status, `owner: ${path}`).toBe(200);
        const ownerSees = markerOfOwner(type, world, data.prefix);
        expect(own.body, `owner: ${path}`).toContain(ownerSees);

        // Act
        const foreign = await ask(apiB, full);

        // Assert
        expect.soft(foreign.status, path).toBe(200);
        expect.soft(foreign.body, path).not.toContain(data.prefix);
        expect.soft(foreign.body, path).not.toContain(ownerSees);
      });
    }
  });

  test(
    'TC-SEC-12 Lists of another user contain none of my data: exchange rates',
    {
      tag: '@exclusive',
    },
    async ({ api, apiB, data }) => {
      // Arrange
      const type = OWNED_TYPES.find((entry) => entry.type === 'exchange rate')!;
      const rate = await type.create({ api, data });
      const idsSeenBy = async (client: APIRequestContext) =>
        (await listResources(client, '/api/v1/exchange-rates')).map((entry) => entry.id);
      expect(await idsSeenBy(api)).toContain(rate.id);

      // Act
      const foreignIds = await idsSeenBy(apiB);

      // Assert
      expect(foreignIds).not.toContain(rate.id);
    },
  );

  test('TC-SEC-13 Search of another user finds none of my data', async ({ api, apiB, data }) => {
    // Arrange
    const world = await createWorld({ api, data });

    for (const search of SEARCHES) {
      await test.step(search.label, async () => {
        const path = search.path(world, data.prefix);
        expect((await ask(api, path)).body, `owner: ${path}`).toContain(data.prefix);

        // Act
        const foreign = await ask(apiB, path);

        // Assert
        expect.soft(foreign.status, path).toBe(200);
        expect.soft(foreign.body, path).toContain('"data":[]');
      });
    }
  });

  test('TC-SEC-14 Autocomplete of another user suggests none of my data', async ({
    api,
    apiB,
    data,
  }) => {
    // Arrange
    await createWorld({ api, data });

    for (const kind of AUTOCOMPLETES) {
      await test.step(kind, async () => {
        const path = `autocomplete/${kind}?query=${data.prefix}&limit=100`;
        expect((await ask(api, path)).body, `owner: ${path}`).toContain(data.prefix);

        // Act
        const foreign = await ask(apiB, path);

        // Assert
        expect.soft(foreign.status, path).toBe(200);
        expect.soft(foreign.body, path).toBe('[]');
      });
    }
  });

  test('TC-SEC-15 Reports and exports of another user contain none of my data', async ({
    api,
    apiB,
    data,
  }) => {
    // Arrange
    const world = await createWorld({ api, data });

    for (const insight of INSIGHTS) {
      const path = insight(world);

      await test.step(path, async () => {
        expect((await ask(api, path)).body, `owner: ${path}`).not.toBe('[]');

        // Act
        const foreign = await ask(apiB, path);

        // Assert: an unknown id is dropped and user B gets only own data (open question OQ-12)
        expect.soft(foreign.status, path).toBe(200);
        expect.soft(foreign.body, path).not.toContain(data.prefix);
        expect.soft(foreign.body, path).not.toContain(`"id":"${world.account.id}"`);
      });
    }

    const named = [...EXPORTS.map(exportPath), ...CHARTS.map((chart) => chart(world))];
    for (const path of named) {
      await test.step(path, async () => {
        const own = await ask(api, path);
        expect(own.body, `owner: ${path}`).toContain(data.prefix);

        // Act
        const foreign = await ask(apiB, path);

        // Assert
        expect.soft(foreign.status, path).toBe(200);
        expect.soft(foreign.body, path).not.toContain(data.prefix);
      });
    }
  });

  test('TC-SEC-16 Naming my user group in a request does not open my data', async ({
    api,
    apiB,
    data,
  }) => {
    // Arrange
    const world = await createWorld({ api, data });
    const groupId = await ownUserGroupId(api);
    const asMyGroup = (path: string) => withParameter(path, `user_group_id=${groupId}`);

    // these requests check the parameter and refuse it
    const refused = [
      'exchange-rates',
      `autocomplete/accounts?query=${data.prefix}`,
      exportPath('accounts'),
    ];
    for (const path of refused) {
      await test.step(path, async () => {
        // Act
        const foreign = await ask(apiB, asMyGroup(path));

        // Assert
        expect.soft(foreign.status, path).toBe(401);
        expect.soft(foreign.body, path).not.toContain(data.prefix);
      });
    }

    // these ignore the parameter and answer with the data of user B
    const ignored = [
      ...LISTS.filter((list) => list.path !== 'user-groups').map((list) => list.path),
      ...SEARCHES.map((search) => search.path(world, data.prefix)),
    ];
    for (const path of ignored) {
      await test.step(path, async () => {
        // Act
        const foreign = await ask(apiB, asMyGroup(path));

        // Assert
        expect.soft(foreign.status, path).toBe(200);
        expect.soft(foreign.body, path).not.toContain(data.prefix);
      });
    }

    // a single object stays hidden
    const single = await ask(apiB, asMyGroup(`accounts/${world.account.id}`));
    expect(single.status).toBe(404);
  });
});
