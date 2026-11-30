// The sections of the dashboard, each built from one part of data.json.
import { formatDate, formatDuration, formatPercent, plural, shortCommit } from '../format.ts';
import type { DashboardData, HistoryEntry, Layer, RoadmapStatus, Tally } from '../model.ts';
import { isolationTopicId } from '../security-topics.ts';
import { trendMinimum } from '../history.ts';
import { siteConfig } from '../site-config.ts';
import { meter, pyramidBar, sparkline } from './charts.ts';
import { emptyState, escapeHtml, link, resultState, section, state } from './html.ts';
import type { IconName } from './html.ts';

const noResults = 'No test results are available for the latest run.';

export function kpiSection(data: DashboardData): string {
  const tiles = data.kpis
    .map(
      (kpi) => `<div class="card kpi" data-testid="kpi-${kpi.id}">
    <dt>${escapeHtml(kpi.label)}</dt>
    <dd class="kpi-value" data-testid="kpi-${kpi.id}-value">${escapeHtml(kpi.value)}</dd>
    <dd class="kpi-caption">${escapeHtml(kpi.caption)}</dd>
  </div>`,
    )
    .join('\n');
  return `<section aria-labelledby="summary-title">
  <h2 id="summary-title" class="visually-hidden">Latest run at a glance</h2>
  <dl class="kpis">${tiles}</dl>
</section>`;
}

/** "4 of 5 passed" */
function successText(tally: Tally): string {
  return `${tally.passed + tally.flaky} of ${tally.tests} passed`;
}

function pyramidRow(layer: Layer, largest: number): string {
  const summary =
    layer.tests === 0
      ? '<span class="muted">No tests yet</span>'
      : `<strong>${escapeHtml(plural(layer.tests, 'test'))}</strong> ${state(
          layer.result === 'no-tests' ? 'none' : layer.result,
          layer.passRate === null ? 'Not run' : `${formatPercent(layer.passRate)} passed`,
        )}`;
  return `<li class="pyramid-row" data-testid="layer-${layer.id}">
    <span class="pyramid-name">${escapeHtml(layer.label)}</span>
    ${pyramidBar(layer.id, layer.tests, largest)}
    <span class="pyramid-summary">${summary}</span>
  </li>`;
}

export function pyramidSection(data: DashboardData): string {
  const largest = Math.max(0, ...data.layers.map((layer) => layer.tests));
  const body =
    largest === 0
      ? emptyState(noResults)
      : `<ol class="pyramid" aria-label="Number of tests and pass rate by layer">
    ${data.layers.map((layer) => pyramidRow(layer, largest)).join('\n')}
  </ol>
  <p class="note">Bar width grows with the number of tests on a compressed (logarithmic) scale, so that small layers stay visible. The exact numbers are next to the bars.</p>`;
  return section(
    'pyramid',
    'Test pyramid',
    'API tests are the largest layer because they are fast and stable and check business rules, ' +
      'validation and permissions directly. UI and database tests are slower or depend on internal ' +
      'details, so they are kept for key user flows and data integrity.',
    `<div class="card">${body}</div>`,
  );
}

export function coverageSection(data: DashboardData): string {
  const known = data.areas.filter((area) => area.requirements !== null);
  const total = known.reduce((sum, area) => sum + (area.requirements ?? 0), 0);
  const covered = known.reduce((sum, area) => sum + (area.requirementsCovered ?? 0), 0);
  const hasData = known.length > 0 || data.totals.tests > 0;

  const rows = data.areas
    .map((area) => {
      const requirements =
        area.requirements === null || area.requirementsCovered === null
          ? '<span class="muted">No requirement data</span>'
          : `<span class="coverage">${meter(area.requirementsCovered, area.requirements)}<span class="num">${area.requirementsCovered} of ${area.requirements}</span></span>`;
      return `<tr role="row" data-testid="area-${area.id}">
      <th role="rowheader" scope="row"><span class="area-name">${escapeHtml(area.label)}</span> <span class="tag">${escapeHtml(area.id)}</span></th>
      <td role="cell" class="cell-requirements" data-label="Requirements">${requirements}</td>
      <td role="cell" class="cell-tests num" data-label="Tests">${area.tests}</td>
      <td role="cell" class="cell-result">${resultState(area.result)}</td>
    </tr>`;
    })
    .join('\n');

  const outside =
    data.testsOutsideAreas > 0
      ? `<p class="note">${escapeHtml(plural(data.testsOutsideAreas, 'smoke test'))} of the test environment ${
          data.testsOutsideAreas === 1 ? 'belongs' : 'belong'
        } to no area.</p>`
      : '';

  const body = hasData
    ? `<table role="table" class="areas">
    <thead role="rowgroup"><tr role="row">
      <th role="columnheader" scope="col">Area</th>
      <th role="columnheader" scope="col">Requirements with an automated test</th>
      <th role="columnheader" scope="col">Tests</th>
      <th role="columnheader" scope="col">Result</th>
    </tr></thead>
    <tbody role="rowgroup">${rows}</tbody>
  </table>${outside}`
    : emptyState('No coverage data is available.');

  const summary =
    total > 0
      ? `<strong>${covered} of ${total}</strong> requirements have at least one automated test. `
      : '';
  return section(
    'coverage',
    'Coverage by area',
    `${summary}<a href="${siteConfig.docs.traceability}">Traceability matrix (in Czech)</a>`,
    `<div class="card">${body}</div>`,
  );
}

export function securitySection(data: DashboardData): string {
  const { total, topics } = data.security;
  const isolation = topics.find((topic) => topic.id === isolationTopicId);
  const body =
    total.tests === 0
      ? `<div class="card">${emptyState('No security test results are available.')}</div>`
      : `<div class="security">
    <div class="card security-summary">
      <p class="big num" data-testid="isolation-tests">${isolation?.tests ?? 0}</p>
      <p>data isolation tests that try to reach the data of another user</p>
      <p>${resultState(isolation?.result ?? 'no-tests')}</p>
      <p class="muted">All security tests: ${escapeHtml(successText(total))}</p>
    </div>
    <ul class="topics">
      ${topics
        .map(
          (topic) => `<li class="card topic" data-testid="topic-${topic.id}">
        <div class="topic-head"><h3>${escapeHtml(topic.title)}</h3>${resultState(topic.result)}</div>
        <p>${escapeHtml(topic.description)}</p>
        <p class="muted num">${topic.tests === 0 ? 'No tests in this run' : escapeHtml(successText(topic))}</p>
      </li>`,
        )
        .join('\n')}
    </ul>
  </div>`;
  return section(
    'security',
    'Security testing',
    'These tests cover only the requests they list. They are not a security audit and do not prove ' +
      `that the application has no vulnerabilities. <a href="${siteConfig.docs.securityTesting}">What is tested and why</a>`,
    body,
  );
}

export function findingsSection(data: DashboardData): string {
  let body: string;
  if (data.findings === null) {
    body = `<div class="card">${emptyState('The list of findings is not available.')}</div>`;
  } else if (data.findings.length === 0) {
    body = `<div class="card">${emptyState('No findings are recorded yet.')}</div>`;
  } else {
    body = `<ul class="findings">${data.findings
      .map(
        (finding) => `<li class="card finding" data-testid="finding">
      <div class="finding-head"><span class="mono">${escapeHtml(finding.id)}</span><span class="tag">${escapeHtml(finding.type)}</span></div>
      <h3${finding.titleLanguage === 'cs' ? ' lang="cs"' : ''}>${escapeHtml(finding.title)}</h3>
      <div class="finding-foot">
        <span class="badge badge-${escapeHtml(finding.severity.toLowerCase().replace(' ', '-'))}">Severity: ${escapeHtml(finding.severity)}</span>
        <span class="muted">${finding.reportUrl ? link(finding.reportUrl, finding.reportStatus) : escapeHtml(finding.reportStatus)}</span>
      </div>
    </li>`,
      )
      .join('\n')}</ul>`;
  }
  return section(
    'findings',
    'Findings',
    'Behaviour of Firefly III that was reproduced during testing. Severity is the proposal of this ' +
      `project. <a href="${siteConfig.docs.findings}">Steps and evidence (in Czech)</a>`,
    body,
  );
}

function pointLabel(entry: HistoryEntry, value: string): string {
  return `${formatDate(entry.startedAt)} · commit ${shortCommit(entry.commit)} · ${value}`;
}

function trendPanel(title: string, latest: string, range: string, chart: string): string {
  return `<div class="card trend-panel">
    <div class="trend-head"><h3>${title}</h3><p class="trend-latest num">${escapeHtml(latest)}</p></div>
    ${chart}
    <p class="muted num">${escapeHtml(range)}</p>
  </div>`;
}

export function trendSection(data: DashboardData): string {
  const history = data.history;
  const intro = 'Pass rate and duration of the latest test runs, oldest on the left.';
  const newest = history.at(-1);
  if (!newest || history.length < trendMinimum) {
    return section(
      'trend',
      'Trend',
      '',
      `<p class="muted">Trend appears after ${trendMinimum} runs, now: ${history.length}</p>`,
    );
  }

  const rates = history.flatMap((entry) => (entry.passRate === null ? [] : [entry.passRate]));
  const durations = history.map((entry) => entry.durationMs);
  const lowestRate = rates.length ? Math.min(...rates) : null;
  const passChart = sparkline(
    'Pass rate',
    history.map((entry) => ({
      value: entry.passRate,
      label: pointLabel(entry, `pass rate ${formatPercent(entry.passRate)}`),
    })),
    // the axis starts at 90 % or below the worst run, so small drops stay visible
    [Math.max(0, Math.min(90, Math.floor(lowestRate ?? 90) - 5)), 100],
  );
  const durationChart = sparkline(
    'Duration',
    history.map((entry) => ({
      value: entry.durationMs,
      label: pointLabel(entry, `duration ${formatDuration(entry.durationMs)}`),
    })),
    [0, Math.max(...durations) * 1.15],
  );

  const table = `<details class="card">
    <summary>Show the runs as a table</summary>
    <table class="runs">
      <thead><tr><th scope="col">Date</th><th scope="col">Commit</th><th scope="col">Pass rate</th><th scope="col">Duration</th></tr></thead>
      <tbody>${[...history]
        .reverse()
        .map(
          (entry) => `<tr data-testid="history-row">
        <td>${link(entry.url, formatDate(entry.startedAt))}</td>
        <td class="mono">${escapeHtml(shortCommit(entry.commit))}</td>
        <td class="num">${formatPercent(entry.passRate)}</td>
        <td class="num">${formatDuration(entry.durationMs)}</td>
      </tr>`,
        )
        .join('')}</tbody>
    </table>
  </details>`;

  return section(
    'trend',
    'Trend',
    intro,
    `<div class="trend">
    ${trendPanel(
      'Pass rate',
      formatPercent(newest.passRate),
      lowestRate === null
        ? plural(history.length, 'run')
        : `${plural(history.length, 'run')}, lowest ${formatPercent(lowestRate)}`,
      passChart,
    )}
    ${trendPanel(
      'Duration',
      formatDuration(newest.durationMs),
      `${plural(history.length, 'run')}, longest ${formatDuration(Math.max(...durations))}`,
      durationChart,
    )}
  </div>${table}`,
  );
}

export function aboutSection(): string {
  const { about, linkedInUrl, githubUrl } = siteConfig.author;
  const links = [
    ['LinkedIn', linkedInUrl],
    ['GitHub', githubUrl],
  ]
    .filter(([, address]) => address)
    .map(([name, address]) => `<li>${link(address, name)}</li>`)
    .join('');
  return section(
    'about',
    'About the author',
    '',
    `<div class="card about"><p>${escapeHtml(about)}</p><ul class="about-links">${links}</ul></div>`,
  );
}

const roadmapStates: Record<RoadmapStatus, [IconName, string]> = {
  done: ['passed', 'Done'],
  'in-progress': ['running', 'In progress'],
  planned: ['none', 'Planned'],
};

export function roadmapSection(data: DashboardData): string {
  const body = data.roadmap.length
    ? `<ol class="roadmap">${data.roadmap
        .map(
          (phase) => `<li class="card phase phase-${phase.status}" data-testid="phase">
      <p class="muted">Phase ${phase.phase}</p>
      <h3>${escapeHtml(phase.title)}</h3>
      <p>${escapeHtml(phase.summary)}</p>
      ${state(...roadmapStates[phase.status])}
    </li>`,
        )
        .join('\n')}</ol>`
    : `<div class="card">${emptyState('The roadmap is not available.')}</div>`;
  return section('roadmap', 'Project roadmap', '', body);
}
