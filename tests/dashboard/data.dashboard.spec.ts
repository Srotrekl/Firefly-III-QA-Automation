// What the build script puts on the dashboard, checked with invented test results.
import { execFile } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { promisify } from 'node:util';
import { expect, test } from '@playwright/test';
import { parseTraceability } from '../../src/dashboard/documents';
import { buildSample, earlierRun, greenTests as green, reportMarker } from './sample-build';
import type { SampleTest } from './sample-build';

function withOutcome(outcome: SampleTest['outcome']): SampleTest[] {
  return [...green, { project: 'api', title: 'TC-ACC-02 other', outcome }];
}

/** Every file under the folder that contains the text of the Playwright report. */
function filesWithReport(folder: string): string[] {
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(entry.parentPath, entry.name))
    .filter((file) => readFileSync(file, 'utf8').includes(reportMarker))
    .map((file) => path.relative(folder, file).replaceAll('\\', '/'));
}

const blocked: [string, SampleTest[] | undefined][] = [
  ['a failed test', withOutcome('failed')],
  ['a flaky test', withOutcome('flaky')],
  ['a test that did not run', withOutcome('did-not-run')],
  ['an expected failure with its error', withOutcome('expected-failure')],
  [
    'a failed setup',
    [
      { project: 'setup', title: 'create users', outcome: 'failed' },
      { project: 'api', title: 'TC-ACC-01 one', outcome: 'did-not-run' },
    ],
  ],
  ['no results', undefined],
];

test.describe('Dashboard data', { tag: ['@regression', '@dashboard'] }, () => {
  test('TC-DSH-06 Full report is published for a fully green run', () => {
    const built = buildSample(test.info().outputPath('green'), { tests: green });

    expect(built.data.fullReport).toEqual({ available: true, reason: 'published' });
    expect(filesWithReport(built.folder)).toEqual(['report/index.html']);
  });

  for (const [name, tests] of blocked) {
    test(`TC-DSH-06 Full report is not published: ${name}`, async ({ page }, testInfo) => {
      const built = buildSample(testInfo.outputPath('blocked'), { tests });

      expect(built.data.fullReport.available).toBe(false);
      expect(filesWithReport(built.folder)).toEqual([]);
      await page.goto(built.pageUrl);
      await page.getByRole('link', { name: 'Full report' }).click();
      await expect(page.getByRole('heading', { name: 'Full report not published' })).toBeVisible();
    });
  }

  for (const [name, reportStep] of [
    // invented values, only their form matters
    [
      'an API token',
      `{"accessToken":"eyJ${'a'.repeat(20)}.eyJ${'b'.repeat(20)}.${'c'.repeat(20)}"}`,
    ],
    ['a webhook secret', '{"data":{"attributes":{"secret":"invented-value"}}}'],
    ['a database error', '{"message":"Internal Firefly III Exception: SQLSTATE[00000]"}'],
  ]) {
    test(`TC-DSH-06 Green report is held back when it contains ${name}`, () => {
      const built = buildSample(test.info().outputPath('content'), { tests: green, reportStep });

      expect(built.data.fullReport).toEqual({ available: false, reason: 'sensitive' });
      expect(filesWithReport(built.folder)).toEqual([]);
    });
  }

  test('TC-DSH-07 Numbers are counted from the results, without the setup', async ({
    page,
  }, testInfo) => {
    const built = buildSample(testInfo.outputPath('counted'), {
      documents: true,
      tests: [
        ...green,
        { project: 'api', title: 'TC-TRX-01 broken', outcome: 'failed' },
        { project: 'api', title: 'TC-TRX-02 waiting', outcome: 'did-not-run' },
      ],
    });
    const { data } = built;

    expect(data.run.status).toBe('failed');
    expect(data.totals).toMatchObject({ tests: 7, passed: 5, failed: 1, notRun: 1 });
    expect(Object.fromEntries(data.layers.map((layer) => [layer.id, layer.tests]))).toEqual({
      db: 1,
      ui: 1,
      api: 5,
    });
    expect(data.areas.find((area) => area.id === 'TRX')).toMatchObject({
      tests: 2,
      result: 'failed',
    });
    expect(data.security.total.tests).toBe(2);
    expect(data.testsOutsideAreas).toBe(2);
    await page.goto(built.pageUrl);
    await expect(page.getByTestId('run-state')).toHaveText('Latest run failed');
    await expect(page.getByTestId('kpi-pass-rate-value')).toHaveText('71.4%');
    await expect(page.getByTestId('kpi-pass-rate')).toContainText('1 failed, 1 did not run');
  });

  test('TC-DSH-07 History keeps the newest 30 runs including the new one', () => {
    const history = Array.from({ length: 30 }, (_, index) => earlierRun(index + 1));

    const { data } = buildSample(test.info().outputPath('history'), { tests: green, history });

    expect(data.history).toHaveLength(30);
    expect(data.history[0].id).toBe('old-2');
    expect(data.history.at(-1)).toMatchObject({ tests: 5, passed: 5, commit: 'abc1234def' });
  });

  test('TC-DSH-07 A requirement counts as covered only when an automated test is named', () => {
    const matrix = [
      '| REQ-AUTH-01 | vysoká | TC-AUTH-01 (API) | TC-AUTH-01: `tests/api/auth.api.spec.ts` |',
      '| REQ-AUTH-02 | vysoká | TC-AUTH-05 (UI) | – |',
      '| REQ-SEC-07 | nízká | TC-SEC-08 (UI) | – (zatím neautomatizováno, viz TEST_CASES.md) |',
    ].join('\n');

    const covered = parseTraceability(matrix).map((item) => [item.id, item.covered]);

    expect(covered).toEqual([
      ['REQ-AUTH-01', true],
      ['REQ-AUTH-02', false],
      ['REQ-SEC-07', false],
    ]);
  });

  for (const [status, succeeds] of [
    [404, true],
    [500, false],
  ] as const) {
    test(`TC-DSH-08 History download: answer ${status}`, async () => {
      const server = createServer((_, response) => response.writeHead(status).end());
      await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
      const { port } = server.address() as AddressInfo;
      const file = test.info().outputPath('history.json');
      writeFileSync(file, 'left over from an earlier run');

      const download = promisify(execFile)(process.execPath, [
        '--disable-warning=MODULE_TYPELESS_PACKAGE_JSON',
        path.resolve(__dirname, '../../scripts/fetch-history.ts'),
        `http://127.0.0.1:${port}/history.json`,
        file,
      ]);
      const succeeded = await download.then(
        () => true,
        () => false,
      );
      server.close();

      expect(succeeded).toBe(succeeds);
      expect(existsSync(file)).toBe(false);
    });
  }
});
