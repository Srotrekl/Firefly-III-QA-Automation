// What a test run prints in CI, checked with a small invented test run.
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';

/** Stands for an answer of the application: it must not appear in the log of CI. */
const secret = 'ANSWER-OF-THE-APPLICATION';

const failingTests = `
import { expect, test } from '@playwright/test';
test('TC-X-01 broken test', () => {
  process.stdout.write('${secret} on stdout\\n');
  process.stderr.write('${secret} on stderr\\n');
  expect('${secret}', '${secret} as a message').toBe('');
});
test('TC-X-02 passing test', () => {});
`;

const unreadableFile = `throw new Error('${secret} while loading');`;

/** Runs the invented tests with the same choice of reporter as the real configurations. */
function runTests(spec: string, ci: string): string {
  const folder = test.info().outputPath('run');
  mkdirSync(folder, { recursive: true });
  const helper = path
    .relative(folder, path.resolve(__dirname, '../../src/console-reporter'))
    .replaceAll('\\', '/');
  writeFileSync(path.join(folder, 'sample.spec.ts'), spec);
  writeFileSync(
    path.join(folder, 'playwright.config.ts'),
    `import { consoleReporter } from '${helper}';
export default { testDir: '.', outputDir: './results', reporter: [consoleReporter()] };
`,
  );
  const run = spawnSync(
    process.execPath,
    [require.resolve('@playwright/test/cli'), 'test', '-c', folder],
    { env: { ...process.env, CI: ci, FORCE_COLOR: '0' }, encoding: 'utf8' },
  );
  return run.stdout + run.stderr;
}

test.describe('Log of CI', { tag: ['@regression', '@dashboard'] }, () => {
  test('TC-DSH-14 CI log names failed tests without their details', () => {
    const log = runTests(failingTests, '1');

    expect(log).toContain('failed: sample.spec.ts › TC-X-01 broken test');
    expect(log).toContain('1 passed, 1 failed, 0 flaky, 0 did not run');
    expect(log).not.toContain(secret);
    expect(log).not.toContain('TC-X-02');
  });

  test('TC-DSH-14 CI log hides the details of an error outside of tests', () => {
    const log = runTests(unreadableFile, '1');

    // Playwright reports the broken file and then that it found no tests
    expect(log).toMatch(/Errors outside of tests: \d+ \(details are not printed\)/);
    expect(log).not.toContain(secret);
  });

  test('TC-DSH-14 Outside CI the details of a failure are printed', () => {
    const log = runTests(failingTests, '');

    expect(log).toContain(`${secret} as a message`);
  });
});
