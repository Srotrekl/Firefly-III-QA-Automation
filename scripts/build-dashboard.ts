// Builds the static dashboard: site/index.html, site/data.json, site/history.json and site/report/.
// Run: npm run dashboard:build. Every source is optional; a missing one becomes an empty state.
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { buildData } from '../src/dashboard/build-data.ts';
import { parseFindings, parseRoadmap, parseTraceability } from '../src/dashboard/documents.ts';
import { parseHistory } from '../src/dashboard/history.ts';
import { isPlaywrightJson } from '../src/dashboard/playwright-results.ts';
import type { PlaywrightJson } from '../src/dashboard/playwright-results.ts';
import { renderPage, renderReportPlaceholder } from '../src/dashboard/render/page.ts';
import { checkHtmlReport } from '../src/dashboard/report-content.ts';
import { pinnedFireflyVersion } from '../src/pinned-version.ts';

const root = path.resolve(import.meta.dirname, '..');
const fromRoot = (...parts: string[]): string => path.join(root, ...parts);

const { values: options } = parseArgs({
  options: {
    results: { type: 'string', default: fromRoot('test-results/results.json') },
    report: { type: 'string', default: fromRoot('playwright-report') },
    history: { type: 'string', default: fromRoot('test-results/history.json') },
    traceability: { type: 'string', default: fromRoot('docs/TRACEABILITY.md') },
    findings: { type: 'string', default: fromRoot('docs/FINDINGS.md') },
    roadmap: { type: 'string', default: fromRoot('docs/roadmap.json') },
    compose: { type: 'string', default: fromRoot('docker/docker-compose.yml') },
    out: { type: 'string', default: fromRoot('site') },
  },
});

/** The result of reading a source, or null with a warning when it cannot be used. */
function source<T>(name: string, read: () => T): T | null {
  try {
    return read();
  } catch (error) {
    // the message can quote the file, which must not get into the public log of CI
    const reason = process.env.CI ? '' : `: ${(error as Error).message}`;
    process.stderr.write(`Warning: ${name} is not used${reason}\n`);
    return null;
  }
}

const text = (file: string): string => readFileSync(file, 'utf8');

function readResults(file: string): PlaywrightJson {
  const value: unknown = JSON.parse(text(file));
  if (!isPlaywrightJson(value)) {
    throw new Error(`${file} is not a Playwright JSON report`);
  }
  return value;
}

function localCommit(): string | null {
  try {
    return execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
  } catch {
    return null;
  }
}

const { GITHUB_RUN_ID, GITHUB_REPOSITORY, GITHUB_SERVER_URL, DASHBOARD_COMMIT } = process.env;

const data = buildData({
  results: source('the test results', () => readResults(options.results)),
  reportContent: checkHtmlReport(options.report),
  requirements: source('the traceability matrix', () =>
    parseTraceability(text(options.traceability)),
  ),
  findings: source('the findings', () => parseFindings(text(options.findings))),
  roadmap: source('the roadmap', () => parseRoadmap(text(options.roadmap))) ?? [],
  // no file simply means that there is no history yet
  history: existsSync(options.history)
    ? (source('the history', () => parseHistory(text(options.history))) ?? [])
    : [],
  fireflyVersion: source('the Firefly III version', () => pinnedFireflyVersion(options.compose)),
  origin: {
    // an empty variable is the same as a missing one
    runId: GITHUB_RUN_ID || null,
    commit: DASHBOARD_COMMIT || process.env.GITHUB_SHA || localCommit(),
    runUrl:
      GITHUB_RUN_ID && GITHUB_REPOSITORY && GITHUB_SERVER_URL
        ? `${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}`
        : null,
  },
  generatedAt: new Date().toISOString(),
});

const asset = (name: string): string => text(fromRoot('src/dashboard/assets', name));
const assets = {
  styles: asset('styles.css'),
  themeScript: asset('theme.js'),
  pageScript: asset('page.js'),
};

// remove only what this script creates
const output = (name: string): string => path.join(options.out, name);
for (const name of ['index.html', 'data.json', 'history.json', 'og.png', 'report']) {
  rmSync(output(name), { recursive: true, force: true });
}
mkdirSync(output('report'), { recursive: true });

writeFileSync(output('index.html'), renderPage(data, assets));
writeFileSync(output('data.json'), `${JSON.stringify(data, null, 2)}\n`);
writeFileSync(output('history.json'), `${JSON.stringify(data.history, null, 2)}\n`);
cpSync(fromRoot('src/dashboard/assets/og.png'), output('og.png'));

if (data.fullReport.available) {
  cpSync(options.report, output('report'), { recursive: true });
} else {
  writeFileSync(output('report/index.html'), renderReportPlaceholder(data, assets));
}

process.stdout.write(
  `Dashboard written to ${options.out}\n` +
    `Run: ${data.run.status}, tests: ${data.totals.tests}, full report: ${data.fullReport.reason}\n`,
);
