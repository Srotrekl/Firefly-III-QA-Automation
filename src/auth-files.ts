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
