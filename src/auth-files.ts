// Files that the global setup writes and the tests read. The folder .auth/ is not committed.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const authDir = path.resolve(__dirname, '../.auth');

/** "a" owns the data in the tests, "b" is the second user who must not see it. */
export type UserKey = 'a' | 'b';

/** Logged-in browser session (Playwright "storageState"). */
export const userStateFiles: Record<UserKey, string> = {
  a: path.join(authDir, 'user.json'),
  b: path.join(authDir, 'user-b.json'),
};

const tokenFiles: Record<UserKey, string> = {
  a: path.join(authDir, 'token.json'),
  b: path.join(authDir, 'token-b.json'),
};

const perWorkerAuthDir = path.join(authDir, 'workers');

/** Browser engines tests run against (phase 5a adds "firefox" next to the original "chromium"). */
export type BrowserKey = 'chromium' | 'firefox';

/**
 * This slot's own logged-in session for the given user and browser (see session.fixtures.ts). Keyed
 * by parallelIndex, not Playwright's workerIndex: workerIndex keeps climbing whenever a worker
 * restarts after a crash, so a file for it would never have been written. Also keyed by browser: a
 * storage state file is written by (and loaded into) one specific browser engine, and Chromium's and
 * Firefox's sessions-setup projects can run their own worker slots at the same time, so without this
 * they would overwrite each other's files for the same parallelIndex.
 */
export function workerStateFile(user: UserKey, browser: BrowserKey, parallelIndex: number): string {
  return path.join(perWorkerAuthDir, `user-${user}-${browser}-${parallelIndex}.json`);
}

interface TokenFile {
  token: string;
}

export function readSavedToken(user: UserKey): string | undefined {
  if (!existsSync(tokenFiles[user])) {
    return undefined;
  }
  return (JSON.parse(readFileSync(tokenFiles[user], 'utf8')) as TokenFile).token;
}

export function saveToken(user: UserKey, token: string): void {
  mkdirSync(authDir, { recursive: true });
  const content: TokenFile = { token };
  writeFileSync(tokenFiles[user], JSON.stringify(content, null, 2));
}
