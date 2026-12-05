// DB access on top of the data fixtures, for DB-only tests (no browser) that create their own data
// over the API first and then check it in the database (phase 4, tests/db/integrity.db.spec.ts).
import type { Client } from 'pg';
import { connectReadOnly } from '../db/client';
import { test as base } from './data.fixtures';

interface DbDataFixtures {
  /** Connection logged in as the read-only database user. */
  db: Client;
}

export const test = base.extend<DbDataFixtures>({
  // Playwright requires "{}" here when a fixture needs no other fixture
  // eslint-disable-next-line no-empty-pattern
  db: async ({}, use) => {
    const client = await connectReadOnly();
    await use(client);
    await client.end();
  },
});

export { expect } from '@playwright/test';
