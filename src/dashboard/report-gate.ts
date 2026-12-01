// Decides whether the full Playwright report may be published.
//
// The report of a failed test contains the error message and a trace with complete requests and
// answers of the application. Such details must not appear on a public site, so the report is
// published only when the whole run is green, nothing like that is stored in it and the check of its
// content (report-content.ts) finds no token or server error.
import type { FullReport, RunStatus } from './model.ts';
import type { ReportContent } from './report-content.ts';
import type { PlaywrightJson, TestRecord } from './playwright-results.ts';

export function decideFullReport(
  results: PlaywrightJson | null,
  /** every test of the run, including the setup */
  tests: TestRecord[],
  status: RunStatus,
  content: ReportContent,
): FullReport {
  if (!results || content === 'missing') {
    return { available: false, reason: 'missing' };
  }
  const green =
    status === 'passed' &&
    (results.errors?.length ?? 0) === 0 &&
    tests.every(
      (test) => (test.outcome === 'passed' || test.outcome === 'skipped') && !test.hasEvidence,
    );
  if (!green) {
    return { available: false, reason: 'not-green' };
  }
  return content === 'clean'
    ? { available: true, reason: 'published' }
    : { available: false, reason: 'sensitive' };
}
