// Reads the file written by the Playwright JSON reporter.
import type { Outcome } from './model.ts';

interface JsonResult {
  errors?: unknown[];
  attachments?: unknown[];
}

interface JsonTest {
  projectName: string;
  expectedStatus: string;
  status: 'expected' | 'unexpected' | 'flaky' | 'skipped';
  results?: JsonResult[];
}

interface JsonSpec {
  title: string;
  tags?: string[];
  tests: JsonTest[];
}

interface JsonSuite {
  specs?: JsonSpec[];
  suites?: JsonSuite[];
}

export interface PlaywrightJson {
  suites: JsonSuite[];
  errors?: unknown[];
  stats: { startTime: string; duration: number };
}

export interface TestRecord {
  title: string;
  project: string;
  tags: string[];
  outcome: Outcome;
  /** an error message or a file (trace, screenshot) is stored for this test */
  hasEvidence: boolean;
}

export function isPlaywrightJson(value: unknown): value is PlaywrightJson {
  const report = value as PlaywrightJson | null;
  return (
    Array.isArray(report?.suites) &&
    typeof report.stats?.startTime === 'string' &&
    typeof report.stats.duration === 'number'
  );
}

function outcomeOf(test: JsonTest): Outcome {
  switch (test.status) {
    case 'expected':
      return 'passed';
    case 'unexpected':
      return 'failed';
    case 'flaky':
      return 'flaky';
    case 'skipped':
      // a test that was meant to run but did not (for example because the setup failed)
      return test.expectedStatus === 'skipped' ? 'skipped' : 'not-run';
  }
}

export function readTests(report: PlaywrightJson): TestRecord[] {
  const records: TestRecord[] = [];
  const visit = (suite: JsonSuite): void => {
    for (const spec of suite.specs ?? []) {
      for (const test of spec.tests) {
        records.push({
          title: spec.title,
          project: test.projectName,
          tags: (spec.tags ?? []).map((tag) => tag.replace(/^@/, '')),
          outcome: outcomeOf(test),
          hasEvidence: (test.results ?? []).some(
            (result) => (result.errors?.length ?? 0) > 0 || (result.attachments?.length ?? 0) > 0,
          ),
        });
      }
    }
    suite.suites?.forEach(visit);
  };
  report.suites.forEach(visit);
  return records;
}

/** "TC-SEC-09 Another user …" -> { id: "TC-SEC-09", area: "SEC" } */
export function scenarioOf(title: string): { id: string; area: string } | null {
  const match = /^(TC-([A-Z]+)-\d+)\b/.exec(title);
  return match ? { id: match[1], area: match[2] } : null;
}
