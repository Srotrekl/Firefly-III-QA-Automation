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

/**
 * This slot's own logged-in session for the given user (see session.fixtures.ts). Keyed by
 * parallelIndex, not Playwright's workerIndex: workerIndex keeps climbing whenever a worker
 * restarts after a crash, so a file for it would never have been written.
 */
export function workerStateFile(user: UserKey, parallelIndex: number): string {
  return path.join(perWorkerAuthDir, `user-${user}-${parallelIndex}.json`);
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
