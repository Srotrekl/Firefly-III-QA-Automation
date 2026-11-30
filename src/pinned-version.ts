// The only place where the Firefly III version is written down is docker/docker-compose.yml.
import { readFileSync } from 'node:fs';
import path from 'node:path';

const composeFile = path.resolve(__dirname, '../docker/docker-compose.yml');

export function pinnedFireflyVersion(): string {
  const match = /image:\s*fireflyiii\/core:version-(\d+\.\d+\.\d+)/.exec(
    readFileSync(composeFile, 'utf8'),
  );
  if (!match) {
    throw new Error(`No pinned "fireflyiii/core:version-X.Y.Z" image found in ${composeFile}`);
  }
  return match[1];
}
