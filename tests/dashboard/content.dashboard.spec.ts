// What single sections show, and which results CI may upload.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { siteConfig } from '../../src/dashboard/site-config';
import { buildSample, earlierRun, greenTests, playwrightJson } from './sample-build';
import type { SampleSources, SampleTest } from './sample-build';

/** A folder like test-results/: files of a failed test and results.json of the run. */
function testResultsFolder(
  name: string,
  tests?: SampleTest[],
  extra: Record<string, string> = {},
): string {
  const folder = test.info().outputPath(name);
  mkdirSync(folder, { recursive: true });
  writeFileSync(path.join(folder, 'error-context.md'), '# Error details\nExpected 100, got 0');
  if (tests) {
    writeFileSync(path.join(folder, 'results.json'), JSON.stringify(playwrightJson(tests)));
  }
  for (const [file, content] of Object.entries(extra)) {
    writeFileSync(path.join(folder, file), content);
  }
  return folder;
}

const failedApiTest: SampleTest = { project: 'api', title: 'TC-ACC-02 x', outcome: 'failed' };
const failedSecurityTest: SampleTest = {
  project: 'api',
  title: 'TC-SEC-09 x',
  tags: ['@security'],
  outcome: 'failed',
};

function apiTests(count: number): SampleTest[] {
  return Array.from({ length: count }, (_, index) => ({
    project: 'api',
    title: `TC-ACC-01 case ${index}`,
  }));
}

const trendCases: [number, SampleSources][] = [
  [0, {}],
  [2, { tests: greenTests, history: [earlierRun(1)] }],
];

const findingsFile = `
| ID | Název | Title (EN) | Typ | Závažnost (návrh) | Nahlášeno |
|---|---|---|---|---|---|
| F-901 | první | Invented finding without a report | bug | nízká | ne |
| F-902 | druhý | Invented finding with a report | bug | nízká | [#12](https://example.com/issues/12) |
`;

const authorLinks = [siteConfig.author.linkedInUrl, siteConfig.author.githubUrl].filter(Boolean);

test.describe('Dashboard content', { tag: ['@regression', '@dashboard'] }, () => {
  test('TC-DSH-09 Pyramid goes from UI over database to API', async ({ page }) => {
    const built = buildSample(test.info().outputPath('pyramid'), {
      tests: [
        ...apiTests(20),
        { project: 'db', title: 'TC-SMK-04 a' },
        { project: 'db', title: 'TC-SMK-05 b' },
        { project: 'ui-chromium', title: 'TC-SMK-03 c' },
      ],
    });
    await page.emulateMedia({ reducedMotion: 'reduce' });

    await page.goto(built.pageUrl);

    const layers = page.getByRole('list', { name: 'Number of tests and pass rate by layer' });
    await expect(layers.getByRole('listitem')).toHaveText([
      /^\s*UI\s*1 test\b/,
      /^\s*Database\s*2 tests/,
      /^\s*API\s*20 tests/,
    ]);
    const bars = await Promise.all(
      ['ui', 'db', 'api'].map(async (id) => (await page.getByTestId(`bar-${id}`).boundingBox())!),
    );
    const [top, middle, base] = bars.map((bar) => bar.width);
    expect(top).toBeLessThan(middle);
    expect(middle).toBeLessThan(base);
    const centres = bars.map((bar) => Math.round(bar.x + bar.width / 2));
    expect(Math.max(...centres) - Math.min(...centres)).toBeLessThanOrEqual(1);
  });

  for (const [runs, sources] of trendCases) {
    test(`TC-DSH-10 Trend is only a line of text under three runs: ${runs}`, async ({ page }) => {
      const built = buildSample(test.info().outputPath('short'), sources);

      await page.goto(built.pageUrl);

      const trend = page.getByRole('region', { name: 'Trend' });
      await expect(trend).toHaveText(
        new RegExp(`^\\s*Trend\\s*Trend appears after 3 runs, now: ${runs}\\s*$`),
      );
      // neither the charts nor the table of runs
      await expect(trend.getByRole('group')).toHaveCount(0);
    });
  }

  test('TC-DSH-10 Trend is shown from three runs', async ({ page }) => {
    const built = buildSample(test.info().outputPath('long'), {
      tests: greenTests,
      history: [earlierRun(1), earlierRun(2)],
    });

    await page.goto(built.pageUrl);

    const trend = page.getByRole('region', { name: 'Trend' });
    await expect(trend.getByRole('group', { name: /^Pass rate, 3 runs/ })).toBeVisible();
    await expect(trend.getByRole('group', { name: /^Duration, 3 runs/ })).toBeVisible();
    await expect(trend.getByTestId('history-row')).toHaveCount(3);
    await expect(trend).not.toContainText('Trend appears');
  });

  test('TC-DSH-11 About the author shows the configured text and links', async ({ page }) => {
    await page.goto('./');

    const about = page.getByRole('region', { name: 'About the author' });
    await expect(about).toContainText(siteConfig.author.about);
    const addresses = await about
      .getByRole('link')
      .evaluateAll((links) => links.map((element) => element.getAttribute('href')));
    expect(addresses).toEqual(authorLinks);
    // written out here, so that a wrong address in the configuration fails the test
    await expect(about.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute(
      'href',
      'https://www.linkedin.com/in/%C5%A1t%C4%9Bp%C3%A1n-rotrekl-41ba2b252',
    );
    expect(addresses).toContain(siteConfig.author.githubUrl);
    await expect(about).not.toContainText(/<|DOPLŇ/);
    const sections = await page.getByRole('heading', { level: 2 }).allTextContents();
    expect(sections.slice(-2)).toEqual(['About the author', 'Project roadmap']);
  });

  test('TC-DSH-12 A finding is reported only with a link to the report', async ({ page }) => {
    const built = buildSample(test.info().outputPath('findings'), { findings: findingsFile });

    await page.goto(built.pageUrl);

    const without = page.getByTestId('finding').filter({ hasText: 'F-901' });
    await expect(without).toContainText('Not reported yet');
    await expect(without.getByRole('link')).toHaveCount(0);
    const reported = page.getByTestId('finding').filter({ hasText: 'F-902' });
    // exact: "Not reported yet" contains the word too
    const reportLink = reported.getByRole('link', { name: 'Reported', exact: true });
    await expect(reportLink).toHaveAttribute('href', 'https://example.com/issues/12');
    await expect(reported).not.toContainText('Not reported');
  });
});

/** Runs the check that CI uses and returns the step outputs and what it wrote to the log. */
function checkArtifacts(
  folder: string,
  testResultsFolder = test.info().outputPath('missing-test-results'),
): { outputs: string[]; log: string } {
  const outputs = test.info().outputPath('github-output.txt');
  writeFileSync(outputs, '');
  const log = execFileSync(
    process.execPath,
    [
      '--disable-warning=MODULE_TYPELESS_PACKAGE_JSON',
      path.resolve(__dirname, '../../scripts/check-artifacts.ts'),
      folder,
      testResultsFolder,
    ],
    { env: { ...process.env, GITHUB_OUTPUT: outputs }, encoding: 'utf8' },
  );
  return { outputs: readFileSync(outputs, 'utf8').trim().split('\n'), log: log.trim() };
}

const omitted = (name: string): string =>
  `Artifact "${name}" omitted because of the content check.`;

const artifactCases: {
  name: string;
  prepare: () => string;
  testResults?: () => string;
  outputs: string[];
  log: string;
}[] = [
  {
    name: 'green run',
    prepare: () => buildSample(test.info().outputPath('a'), { tests: greenTests }).folder,
    outputs: ['report=true', 'dashboard=true', 'testResults=false'],
    log: omitted('test-results'),
  },
  {
    name: 'failed run',
    prepare: () =>
      buildSample(test.info().outputPath('a'), {
        tests: [...greenTests, { project: 'api', title: 'TC-ACC-02 x', outcome: 'failed' }],
      }).folder,
    outputs: ['report=false', 'dashboard=true', 'testResults=false'],
    log: `${omitted('playwright-report')}\n${omitted('test-results')}`,
  },
  {
    name: 'green report with a webhook secret',
    prepare: () =>
      buildSample(test.info().outputPath('a'), {
        tests: greenTests,
        reportStep: '{"secret":"invented-value"}',
      }).folder,
    outputs: ['report=false', 'dashboard=true', 'testResults=false'],
    log: `${omitted('playwright-report')}\n${omitted('test-results')}`,
  },
  {
    name: 'dashboard with a database error',
    prepare: () => {
      const { folder } = buildSample(test.info().outputPath('a'), { tests: greenTests });
      writeFileSync(path.join(folder, 'extra.json'), '"SQLSTATE[00000]"');
      return folder;
    },
    outputs: ['report=true', 'dashboard=false', 'testResults=false'],
    log: `${omitted('dashboard')}\n${omitted('test-results')}`,
  },
  {
    name: 'no dashboard',
    prepare: () => test.info().outputPath('missing'),
    outputs: ['report=false', 'dashboard=false', 'testResults=false'],
    log: `${omitted('playwright-report')}\n${omitted('dashboard')}\n${omitted('test-results')}`,
  },
  {
    name: 'test-results with a clean error-context.md and a failed test that is not a security test',
    prepare: () => buildSample(test.info().outputPath('a'), { tests: greenTests }).folder,
    testResults: () => testResultsFolder('test-results-clean', [...greenTests, failedApiTest]),
    outputs: ['report=true', 'dashboard=true', 'testResults=true'],
    log: '',
  },
  {
    name: 'test-results of a failed security test',
    prepare: () => buildSample(test.info().outputPath('a'), { tests: greenTests }).folder,
    testResults: () =>
      testResultsFolder('test-results-security', [...greenTests, failedSecurityTest]),
    outputs: ['report=true', 'dashboard=true', 'testResults=false'],
    log: omitted('test-results'),
  },
  {
    name: 'test-results of a security test that failed once and passed on a retry',
    prepare: () => buildSample(test.info().outputPath('a'), { tests: greenTests }).folder,
    testResults: () =>
      testResultsFolder('test-results-flaky-security', [
        ...greenTests,
        { ...failedSecurityTest, outcome: 'flaky' },
      ]),
    outputs: ['report=true', 'dashboard=true', 'testResults=false'],
    log: omitted('test-results'),
  },
  {
    name: 'test-results of a failed security test, with only a screenshot as content',
    prepare: () => buildSample(test.info().outputPath('a'), { tests: greenTests }).folder,
    testResults: () => {
      const folder = test.info().outputPath('test-results-screenshot-only');
      mkdirSync(folder, { recursive: true });
      writeFileSync(path.join(folder, 'test-failed-1.png'), 'not a real picture');
      writeFileSync(
        path.join(folder, 'results.json'),
        JSON.stringify(playwrightJson([...greenTests, failedSecurityTest])),
      );
      return folder;
    },
    outputs: ['report=true', 'dashboard=true', 'testResults=false'],
    log: omitted('test-results'),
  },
  {
    name: 'test-results without results.json',
    prepare: () => buildSample(test.info().outputPath('a'), { tests: greenTests }).folder,
    testResults: () => testResultsFolder('test-results-no-json'),
    outputs: ['report=true', 'dashboard=true', 'testResults=false'],
    log: omitted('test-results'),
  },
  {
    name: 'test-results with an unreadable results.json',
    prepare: () => buildSample(test.info().outputPath('a'), { tests: greenTests }).folder,
    testResults: () =>
      testResultsFolder('test-results-broken-json', undefined, { 'results.json': '{not json' }),
    outputs: ['report=true', 'dashboard=true', 'testResults=false'],
    log: omitted('test-results'),
  },
  {
    name: 'test-results with a server error in error-context.md',
    prepare: () => buildSample(test.info().outputPath('a'), { tests: greenTests }).folder,
    testResults: () =>
      testResultsFolder('test-results-sensitive', greenTests, {
        'error-context.md': '# Error details\nSQLSTATE[40P01]: Deadlock detected',
      }),
    outputs: ['report=true', 'dashboard=true', 'testResults=false'],
    log: omitted('test-results'),
  },
];

test.describe('Artifacts of CI', { tag: ['@regression', '@dashboard'] }, () => {
  for (const { name, prepare, testResults, outputs, log } of artifactCases) {
    test(`TC-DSH-13 Artifacts are uploaded only when they pass the check: ${name}`, () => {
      const result = checkArtifacts(prepare(), testResults?.());

      expect(result).toEqual({ outputs, log });
    });
  }
});
