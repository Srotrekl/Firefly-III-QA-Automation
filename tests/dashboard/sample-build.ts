// Builds a dashboard from invented test results, with the same script that CI uses.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { deflateRawSync } from 'node:zlib';
import type { DashboardData, HistoryEntry } from '../../src/dashboard/model';

const root = path.resolve(__dirname, '../..');

export type SampleOutcome = 'passed' | 'failed' | 'flaky' | 'did-not-run' | 'expected-failure';

export interface SampleTest {
  project: string;
  title: string;
  tags?: string[];
  outcome?: SampleOutcome;
}

/** Text that exists only inside the invented Playwright HTML report. */
export const reportMarker = 'SAMPLE-REPORT-CONTENT';

const jsonTests: Record<SampleOutcome, object> = {
  passed: { status: 'expected', expectedStatus: 'passed', results: [{ errors: [] }] },
  failed: {
    status: 'unexpected',
    expectedStatus: 'passed',
    results: [{ errors: [{ message: reportMarker }] }],
  },
  flaky: {
    status: 'flaky',
    expectedStatus: 'passed',
    results: [{ errors: [{ message: reportMarker }] }, { errors: [] }],
  },
  'did-not-run': { status: 'skipped', expectedStatus: 'passed', results: [] },
  'expected-failure': {
    status: 'expected',
    expectedStatus: 'failed',
    results: [{ errors: [{ message: reportMarker }] }],
  },
};

/** The shape the Playwright JSON reporter writes, reduced to what the dashboard reads. */
export function playwrightJson(tests: SampleTest[]): object {
  return {
    errors: [],
    stats: { startTime: '2026-01-31T10:00:00.000Z', duration: 65_000 },
    suites: [
      {
        specs: tests.map(({ project, title, tags = [], outcome = 'passed' }) => ({
          title,
          tags,
          tests: [{ projectName: project, ...jsonTests[outcome] }],
        })),
      },
    ],
  };
}

function reportPage(data: string): string {
  return `<!doctype html><title>report</title>${reportMarker}
<template>data:application/zip;base64,${data}</template>`;
}

/** A zip archive with one file, packed like the data inside a real Playwright report. */
function zip(name: string, content: string): Buffer {
  const data = deflateRawSync(content);
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(8, 8);
  local.writeUInt32LE(data.length, 18);
  local.writeUInt16LE(name.length, 26);
  const central = Buffer.alloc(46);
  central.writeUInt32LE(0x02014b50, 0);
  central.writeUInt16LE(8, 10);
  central.writeUInt32LE(data.length, 20);
  central.writeUInt16LE(name.length, 28);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(1, 10);
  end.writeUInt32LE(local.length + name.length + data.length, 16);
  return Buffer.concat([local, Buffer.from(name), data, central, Buffer.from(name), end]);
}

/** A fully green run with every layer and some security tests. */
export const greenTests: SampleTest[] = [
  { project: 'setup', title: 'create users' },
  { project: 'api', title: 'TC-ACC-01 one' },
  { project: 'api', title: 'TC-SEC-09 two', tags: ['security'] },
  { project: 'api-exclusive', title: 'TC-SEC-20 three', tags: ['security'] },
  { project: 'ui-chromium', title: 'TC-SMK-03 four' },
  { project: 'db', title: 'TC-SMK-04 five' },
];

/** A run of the history, older than the invented current run. */
export function earlierRun(day: number): HistoryEntry {
  return {
    id: `old-${day}`,
    startedAt: new Date(Date.UTC(2025, 0, day)).toISOString(),
    commit: 'abc1234',
    url: null,
    status: 'passed',
    tests: 5,
    passed: 5,
    passRate: 100,
    durationMs: 1000,
  };
}

export interface SampleSources {
  /** the text of FINDINGS.md */
  findings?: string;
  /** a step name inside the invented HTML report */
  reportStep?: string;
  /** without tests there is no results file at all */
  tests?: SampleTest[];
  history?: HistoryEntry[];
  /** use the documents of this repository instead of missing ones */
  documents?: boolean;
}

export interface SampleDashboard {
  folder: string;
  data: DashboardData;
  pageUrl: string;
}

export function buildSample(folder: string, sources: SampleSources): SampleDashboard {
  const input = path.join(folder, 'input');
  const out = path.join(folder, 'site');
  mkdirSync(path.join(input, 'report'), { recursive: true });
  // a path that does not exist stands for a missing source
  const missing = path.join(input, 'missing');
  const write = (name: string, content: unknown): string => {
    const file = path.join(input, name);
    writeFileSync(file, typeof content === 'string' ? content : JSON.stringify(content));
    return file;
  };

  const options: Record<string, string> = {
    results: sources.tests ? write('results.json', playwrightJson(sources.tests)) : missing,
    report: sources.tests ? path.join(input, 'report') : missing,
    history: sources.history ? write('history.json', sources.history) : missing,
    out,
  };
  if (sources.tests) {
    const packed = zip('report.json', JSON.stringify({ step: sources.reportStep ?? 'open' }));
    write('report/index.html', reportPage(packed.toString('base64')));
  }
  if (!sources.documents) {
    Object.assign(options, {
      traceability: missing,
      findings: missing,
      roadmap: missing,
      compose: missing,
    });
  }

  if (sources.findings !== undefined) {
    options.findings = write('findings.md', sources.findings);
  }

  execFileSync(
    process.execPath,
    [
      '--disable-warning=MODULE_TYPELESS_PACKAGE_JSON',
      path.join(root, 'scripts/build-dashboard.ts'),
      ...Object.entries(options).flatMap(([name, value]) => [`--${name}`, value]),
    ],
    // the invented run must not look like the CI run that executes this test
    { env: { ...process.env, GITHUB_RUN_ID: '', DASHBOARD_COMMIT: 'abc1234def' }, stdio: 'pipe' },
  );

  const dataFile = path.join(out, 'data.json');
  if (!existsSync(dataFile)) {
    throw new Error(`The build created no ${dataFile}`);
  }
  return {
    folder: out,
    data: JSON.parse(readFileSync(dataFile, 'utf8')) as DashboardData,
    pageUrl: pathToFileURL(path.join(out, 'index.html')).href,
  };
}
