// Creates docker/.env from docker/.env.example when it does not exist yet.
// An existing docker/.env is never overwritten. Works on Windows and Linux.
import { constants, copyFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const source = fileURLToPath(new URL('../docker/.env.example', import.meta.url));
const target = fileURLToPath(new URL('../docker/.env', import.meta.url));

try {
  copyFileSync(source, target, constants.COPYFILE_EXCL);
  process.stdout.write('Created docker/.env from docker/.env.example\n');
} catch (error) {
  if (error.code !== 'EEXIST') {
    throw error;
  }
}
