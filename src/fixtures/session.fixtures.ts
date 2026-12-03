// This worker slot's own browser session (storage state) for each user.
//
// Every worker uses its own file, instead of all of them sharing the one the global setup wrote
// (.auth/user.json): that file holds a single Laravel session, and a session is a server-side
// resource shared by whoever presents its cookie. Two workers submitting a form "at the same
// moment" with that one cookie are indistinguishable from two tabs of one browser doing the same;
// the server sometimes answers one of them with the other's flash message. This was observed while
// writing phase 3's UI tests, never across user A and user B, only within one user's own shared
// session, so it is a limitation of sharing a session this way, not a security issue (see
// docs/phase-reports/FAZE-3.md). UI tests must not rely on the text of a flash message for this
// reason; check success through the API instead.
//
// The sign-in itself happens once per slot, up front, in tests/ui/sessions/sessions.setup.ts, not
// here: this fixture only reads the file that setup already wrote, keyed by testInfo.parallelIndex
// (not workerIndex, which keeps climbing whenever a worker restarts after a crash, so a file for it
// would never exist).
import { test as base } from '@playwright/test';
import { workerStateFile } from '../auth-files';

interface SessionWorkerFixtures {
  /** This worker's own storage state file for user A, written by the sessions setup project. */
  ownStorageStateA: string;
  /** Same, for user B. */
  ownStorageStateB: string;
}

export const test = base.extend<object, SessionWorkerFixtures>({
  ownStorageStateA: [
    // eslint-disable-next-line no-empty-pattern -- worker-scoped fixture, no other fixture needed
    async ({}, use, workerInfo) => {
      await use(workerStateFile('a', workerInfo.parallelIndex));
    },
    { scope: 'worker' },
  ],
  ownStorageStateB: [
    // eslint-disable-next-line no-empty-pattern -- worker-scoped fixture, no other fixture needed
    async ({}, use, workerInfo) => {
      await use(workerStateFile('b', workerInfo.parallelIndex));
    },
    { scope: 'worker' },
  ],
  // overrides the project's own "use.storageState", only evaluated when a test actually uses a
  // browser context (API tests never do, so they never need either file)
  storageState: async ({ ownStorageStateA }, use) => {
    await use(ownStorageStateA);
  },
});

export { expect } from '@playwright/test';
