// Tells CI which artifacts it may upload: writes "report", "dashboard" and "testResults" (true or
// false) to the outputs of the step. Run after the dashboard is built:
// node scripts/check-artifacts.ts [site folder] [test-results folder]
import { appendFileSync } from 'node:fs';
import path from 'node:path';
import { checkArtifacts } from '../src/dashboard/artifacts.ts';

const site = process.argv[2] ?? path.resolve(import.meta.dirname, '../site');
const testResults = process.argv[3] ?? path.resolve(import.meta.dirname, '../test-results');
const decision = checkArtifacts(site, testResults);
const names = {
  report: 'playwright-report',
  dashboard: 'dashboard',
  testResults: 'test-results',
} as const;

for (const key of ['report', 'dashboard', 'testResults'] as const) {
  if (!decision[key]) {
    // nothing about what was found: the log of a public repository is public too
    process.stdout.write(`Artifact "${names[key]}" omitted because of the content check.\n`);
  }
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, `${key}=${decision[key]}\n`);
  }
}
