// A database connection for a test. It is opened before the test and closed after it.
import { test as base } from '@playwright/test';
import type { Client } from 'pg';
import { connectReadOnly } from '../db/client';

interface DbFixtures {
  /** Connection logged in as the read-only database user. */
  db: Client;
}

export const test = base.extend<DbFixtures>({
  // Playwright requires "{}" here when a fixture needs no other fixture
  // eslint-disable-next-line no-empty-pattern
  db: async ({}, use) => {
    const client = await connectReadOnly();
    await use(client);
    await client.end();
  },
});

export { expect } from '@playwright/test';
