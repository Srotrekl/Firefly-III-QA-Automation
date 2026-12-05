// DB access on top of the UI fixtures, for tests that follow data from the UI through the API and
// into the database (phase 4). Kept separate from db.fixtures.ts, which tests/db/smoke.db.spec.ts
// uses on its own, without "page"/"api"/"data".
import type { Client } from 'pg';
import { connectReadOnly } from '../db/client';
import { test as base } from './ui.fixtures';

interface DbE2eFixtures {
  /** Connection logged in as the read-only database user. */
  db: Client;
}

export const test = base.extend<DbE2eFixtures>({
  // Playwright requires "{}" here when a fixture needs no other fixture
  // eslint-disable-next-line no-empty-pattern
  db: async ({}, use) => {
    const client = await connectReadOnly();
    await use(client);
    await client.end();
  },
});

export { expect } from '@playwright/test';
