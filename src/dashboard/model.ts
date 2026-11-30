// Shape of site/data.json: everything the dashboard shows.

export type Outcome = 'passed' | 'failed' | 'flaky' | 'skipped' | 'not-run';

/** Result of a group of tests (a layer, an area, a security topic). */
export type GroupResult = 'passed' | 'failed' | 'incomplete' | 'no-tests';

export type RunStatus = 'passed' | 'failed' | 'incomplete' | 'no-data';

export interface Tally {
  tests: number;
  passed: number;
  failed: number;
  flaky: number;
  skipped: number;
  notRun: number;
  /** 0 to 100, null when no test finished */
  passRate: number | null;
  result: GroupResult;
}

export interface Run {
  id: string | null;
  status: RunStatus;
  startedAt: string | null;
  durationMs: number | null;
  commit: string | null;
  url: string | null;
}

export type LayerId = 'api' | 'ui' | 'db' | 'other';

export interface Layer extends Tally {
  id: LayerId;
  label: string;
}

export interface Area extends Tally {
  id: string;
  label: string;
  /** null when the traceability matrix could not be read */
  requirements: number | null;
  requirementsCovered: number | null;
}

export interface SecurityTopic extends Tally {
  id: string;
  title: string;
  description: string;
}

export interface Security {
  total: Tally;
  topics: SecurityTopic[];
}

export interface Finding {
  id: string;
  title: string;
  /** "cs" when no English title exists in FINDINGS.md */
  titleLanguage: 'en' | 'cs';
  type: string;
  severity: string;
  reportStatus: string;
  reportUrl: string | null;
}

export interface HistoryEntry {
  id: string;
  startedAt: string;
  commit: string | null;
  url: string | null;
  status: RunStatus;
  tests: number;
  passed: number;
  passRate: number | null;
  durationMs: number;
}

export type RoadmapStatus = 'done' | 'in-progress' | 'planned';

export interface RoadmapPhase {
  phase: number;
  title: string;
  summary: string;
  status: RoadmapStatus;
}

export interface Kpi {
  id: 'tests' | 'pass-rate' | 'duration' | 'findings';
  label: string;
  /** exactly the text shown in the tile */
  value: string;
  caption: string;
}

export interface FullReport {
  /** true only for a fully green run with harmless content, see report-gate.ts */
  available: boolean;
  reason: 'published' | 'not-green' | 'sensitive' | 'missing';
}

export interface DashboardData {
  generatedAt: string;
  fireflyVersion: string | null;
  run: Run;
  kpis: Kpi[];
  totals: Tally;
  layers: Layer[];
  areas: Area[];
  /** tests that belong to no area, for example smoke tests of the environment */
  testsOutsideAreas: number;
  security: Security;
  findings: Finding[] | null;
  history: HistoryEntry[];
  roadmap: RoadmapPhase[];
  fullReport: FullReport;
}
