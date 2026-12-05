// Runs a command inside the "app" container of this project's docker-compose setup.
// Used to reset the login throttle (finding F-011): by the ui-auth-throttle project before and after
// its tests, and by tests/ui/sessions/sessions.setup.ts between batches of logins. No other test may
// depend on reaching into the container.
import { execFile } from 'node:child_process';
import path from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const composeFile = path.resolve(__dirname, '../docker/docker-compose.yml');

/** Clears the application's cache, which also resets the login throttle (RateLimiter) counters. */
export async function clearApplicationCache(): Promise<void> {
  // "-T": no pseudo-TTY, needed to run non-interactively (also in CI)
  await execFileAsync('docker', [
    'compose',
    '-f',
    composeFile,
    'exec',
    '-T',
    'app',
    'php',
    'artisan',
    'cache:clear',
  ]);
}
