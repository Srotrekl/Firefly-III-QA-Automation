// Files that the global setup writes and the tests read. The folder .auth/ is not committed.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const authDir = path.resolve(__dirname, '../.auth');

/** Logged-in browser session (Playwright "storageState"). */
export const userStateFile = path.join(authDir, 'user.json');

const tokenFile = path.join(authDir, 'token.json');

interface TokenFile {
  token: string;
}

export function readSavedToken(): string | undefined {
  if (!existsSync(tokenFile)) {
    return undefined;
  }
  return (JSON.parse(readFileSync(tokenFile, 'utf8')) as TokenFile).token;
}

export function saveToken(token: string): void {
  mkdirSync(authDir, { recursive: true });
  const content: TokenFile = { token };
  writeFileSync(tokenFile, JSON.stringify(content, null, 2));
}
