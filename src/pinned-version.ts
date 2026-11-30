// The only place where the Firefly III version is written down is docker/docker-compose.yml.
import { readFileSync } from 'node:fs';
import path from 'node:path';

// The default path is computed only when no file is given: the dashboard script runs as an ES
// module, where __dirname does not exist, and passes the file itself.
export function pinnedFireflyVersion(
  composeFile = path.resolve(__dirname, '../docker/docker-compose.yml'),
): string {
  const match = /image:\s*fireflyiii\/core:version-(\d+\.\d+\.\d+)/.exec(
    readFileSync(composeFile, 'utf8'),
  );
  if (!match) {
    throw new Error(`No pinned "fireflyiii/core:version-X.Y.Z" image found in ${composeFile}`);
  }
  return match[1];
}
