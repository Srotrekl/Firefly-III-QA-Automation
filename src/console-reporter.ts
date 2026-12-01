// What a test run prints. Both Playwright configurations use it.
import path from 'node:path';
import type { ReporterDescription } from '@playwright/test';

/** In CI only names of failed tests (ci-reporter.ts), on your computer the full list with errors. */
export function consoleReporter(): ReporterDescription {
  return process.env.CI ? [path.resolve(__dirname, 'ci-reporter.ts')] : ['list'];
}
