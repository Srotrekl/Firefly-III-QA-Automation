// Turns the sources (test results and documents) into the content of data.json.
// A source that is missing is passed as null and ends as an empty state, never as a guess.
import type { Requirement } from './documents.ts';
import { formatDuration, formatPercent, noValue, plural } from './format.ts';
import { appendRun } from './history.ts';
import type {
  Area,
  DashboardData,
  Finding,
  HistoryEntry,
  Kpi,
  Layer,
  LayerId,
  RoadmapPhase,
  Run,
  RunStatus,
  Security,
  Tally,
} from './model.ts';
import { readTests, scenarioOf } from './playwright-results.ts';
import type { PlaywrightJson, TestRecord } from './playwright-results.ts';
import type { ReportContent } from './report-content.ts';
import { decideFullReport } from './report-gate.ts';
import { securityTopics } from './security-topics.ts';
import { areaNames } from './site-config.ts';

export interface Sources {
  results: PlaywrightJson | null;
  /** what the check of the Playwright HTML report of the same run found */
  reportContent: ReportContent;
  requirements: Requirement[] | null;
  findings: Finding[] | null;
  roadmap: RoadmapPhase[];
  history: HistoryEntry[];
  fireflyVersion: string | null;
  /** which commit and CI run produced the results */
  origin: { runId: string | null; commit: string | null; runUrl: string | null };
  generatedAt: string;
}

/** The setup creates users and tokens; its steps are not tests of the application. */
const setupProject = 'setup';

export function tally(tests: TestRecord[]): Tally {
  const count = (outcome: TestRecord['outcome']): number =>
    tests.filter((test) => test.outcome === outcome).length;
  const passed = count('passed');
  const failed = count('failed');
  const flaky = count('flaky');
  const skipped = count('skipped');
  const notRun = count('not-run');
  const successful = passed + flaky;
  const finished = successful + failed;
  return {
    tests: tests.length,
    passed,
    failed,
    flaky,
    skipped,
    notRun,
    // tests that did not run lower the rate, tests skipped on purpose do not
    passRate: finished === 0 ? null : (successful / (tests.length - skipped)) * 100,
    result:
      failed > 0 ? 'failed' : notRun > 0 ? 'incomplete' : successful > 0 ? 'passed' : 'no-tests',
  };
}

function runStatus(results: PlaywrightJson, all: TestRecord[], totals: Tally): RunStatus {
  const setupFailed = all.some(
    (test) => test.project === setupProject && test.outcome === 'failed',
  );
  if (setupFailed || totals.failed > 0 || (results.errors?.length ?? 0) > 0) {
    return 'failed';
  }
  if (totals.tests === 0) {
    return 'no-data';
  }
  return totals.notRun > 0 || totals.passed + totals.flaky === 0 ? 'incomplete' : 'passed';
}

function layerOf(project: string): LayerId {
  if (project.startsWith('api')) {
    return 'api';
  }
  if (project.startsWith('ui')) {
    return 'ui';
  }
  return project === 'db' ? 'db' : 'other';
}

// from the top of the pyramid to its base
const layerLabels: [LayerId, string][] = [
  ['ui', 'UI'],
  ['db', 'Database'],
  ['api', 'API'],
  ['other', 'Other'],
];

function buildLayers(tests: TestRecord[]): Layer[] {
  return layerLabels
    .map(([id, label]) => ({
      id,
      label,
      ...tally(tests.filter((test) => layerOf(test.project) === id)),
    }))
    .filter((layer) => layer.id !== 'other' || layer.tests > 0);
}

function buildAreas(tests: TestRecord[], requirements: Requirement[] | null): Area[] {
  const ids = [
    ...new Set([...Object.keys(areaNames), ...(requirements ?? []).map((item) => item.area)]),
  ];
  return ids.map((id) => {
    const own = requirements?.filter((item) => item.area === id) ?? null;
    return {
      id,
      label: areaNames[id] ?? id,
      requirements: own ? own.length : null,
      requirementsCovered: own ? own.filter((item) => item.covered).length : null,
      ...tally(tests.filter((test) => scenarioOf(test.title)?.area === id)),
    };
  });
}

function buildSecurity(tests: TestRecord[]): Security {
  const tagged = tests.filter((test) => test.tags.includes('security'));
  const listed = new Set(securityTopics.flatMap((topic) => topic.scenarios));
  const topics = securityTopics.map(({ id, title, description, scenarios }) => ({
    id,
    title,
    description,
    ...tally(tagged.filter((test) => scenarios.includes(scenarioOf(test.title)?.id ?? ''))),
  }));
  const rest = tagged.filter((test) => !listed.has(scenarioOf(test.title)?.id ?? ''));
  if (rest.length > 0) {
    topics.push({
      id: 'other',
      title: 'Other security checks',
      description: 'Further tests tagged @security, described in the test cases.',
      ...tally(rest),
    });
  }
  return { total: tally(tagged), topics };
}

function passRateCaption(totals: Tally): string {
  if (totals.tests === 0) {
    return 'Share of tests that passed in the latest run';
  }
  const parts = [`${totals.passed + totals.flaky} of ${totals.tests} tests passed`];
  if (totals.failed > 0) {
    parts.push(`${totals.failed} failed`);
  }
  if (totals.notRun > 0) {
    parts.push(`${totals.notRun} did not run`);
  }
  if (totals.skipped > 0) {
    parts.push(`${totals.skipped} skipped on purpose`);
  }
  if (totals.flaky > 0) {
    parts.push(`${totals.flaky} flaky`);
  }
  return parts.join(', ');
}

function findingsCaption(findings: Finding[] | null): string {
  if (!findings?.length) {
    return 'Reproduced problems found in Firefly III';
  }
  const types = [...new Set(findings.map((finding) => finding.type))];
  const parts = types.map((type) => {
    const count = findings.filter((finding) => finding.type === type).length;
    return plural(count, type.toLowerCase(), type === 'Security' ? 'security' : undefined);
  });
  return `Reproduced in Firefly III: ${parts.join(', ')}`;
}

function buildKpis(run: Run, totals: Tally, findings: Finding[] | null): Kpi[] {
  return [
    {
      id: 'tests',
      label: 'Tests',
      value: totals.tests === 0 ? noValue : String(totals.tests),
      caption: 'Test executions in the latest run, Chromium and Firefox counted separately',
    },
    {
      id: 'pass-rate',
      label: 'Pass rate',
      value: formatPercent(totals.passRate),
      caption: passRateCaption(totals),
    },
    {
      id: 'duration',
      label: 'Duration',
      value: formatDuration(run.durationMs),
      caption: 'Time of the whole test run, including its setup',
    },
    {
      id: 'findings',
      label: 'Findings',
      value: findings === null ? noValue : String(findings.length),
      caption: findingsCaption(findings),
    },
  ];
}

export function buildData(sources: Sources): DashboardData {
  const { results, origin } = sources;
  const all = results ? readTests(results) : [];
  const tests = all.filter((test) => test.project !== setupProject);
  const totals = tally(tests);
  const status: RunStatus = results ? runStatus(results, all, totals) : 'no-data';
  const run: Run = {
    id: results ? (origin.runId ?? `local-${results.stats.startTime}`) : null,
    status,
    startedAt: results?.stats.startTime ?? null,
    durationMs: results && status !== 'no-data' ? results.stats.duration : null,
    commit: origin.commit,
    url: origin.runUrl,
  };

  // a run without any result says nothing about the trend
  const entry: HistoryEntry | null =
    run.id && run.startedAt && run.durationMs !== null
      ? {
          id: run.id,
          startedAt: run.startedAt,
          commit: run.commit,
          url: run.url,
          status,
          tests: totals.tests,
          passed: totals.passed + totals.flaky,
          passRate: totals.passRate,
          durationMs: run.durationMs,
        }
      : null;

  return {
    generatedAt: sources.generatedAt,
    fireflyVersion: sources.fireflyVersion,
    run,
    kpis: buildKpis(run, totals, sources.findings),
    totals,
    layers: buildLayers(tests),
    areas: buildAreas(tests, sources.requirements),
    testsOutsideAreas: tests.filter(
      (test) => !Object.hasOwn(areaNames, scenarioOf(test.title)?.area ?? ''),
    ).length,
    security: buildSecurity(tests),
    findings: sources.findings,
    history: appendRun(sources.history, entry),
    roadmap: sources.roadmap,
    fullReport: decideFullReport(results, all, status, sources.reportContent),
  };
}
