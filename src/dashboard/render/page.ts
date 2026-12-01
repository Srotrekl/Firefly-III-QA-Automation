// Puts the whole page together. Styles and scripts are placed inside the file, so the dashboard is
// one request without any external address.
import { formatDate, shortCommit } from '../format.ts';
import type { DashboardData, FullReport, RunStatus } from '../model.ts';
import { siteConfig } from '../site-config.ts';
import { escapeHtml, link, state } from './html.ts';
import type { IconName } from './html.ts';
import {
  aboutSection,
  coverageSection,
  findingsSection,
  kpiSection,
  pyramidSection,
  roadmapSection,
  securitySection,
  trendSection,
} from './sections.ts';

export interface Assets {
  styles: string;
  /** runs before the page is painted, so the chosen theme does not flash */
  themeScript: string;
  pageScript: string;
}

const runStates: Record<RunStatus, [IconName, string]> = {
  passed: ['passed', 'Latest run passed'],
  failed: ['failed', 'Latest run failed'],
  incomplete: ['incomplete', 'Latest run incomplete'],
  'no-data': ['none', 'No test results'],
};

const favicon = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#1b64be"/><path d="m8 17 5 5 11-12" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
)}`;

function document(title: string, assets: Assets, body: string, script: string): string {
  const { description, siteUrl } = siteConfig;
  const image = `${siteUrl}og.png`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(description)}">
<meta name="color-scheme" content="light dark">
<link rel="canonical" href="${siteUrl}">
<link rel="icon" href="${favicon}">
<meta property="og:type" content="website">
<meta property="og:title" content="${escapeHtml(siteConfig.title)}">
<meta property="og:description" content="${escapeHtml(description)}">
<meta property="og:url" content="${siteUrl}">
<meta property="og:image" content="${image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${escapeHtml(siteConfig.title)}: test results dashboard">
<meta name="twitter:card" content="summary_large_image">
<script>${assets.themeScript}</script>
<style>${assets.styles}</style>
</head>
<body>
${body}
${script ? `<script>${script}</script>` : ''}
</body>
</html>
`;
}

function header(data: DashboardData): string {
  const { run } = data;
  const commit = run.commit
    ? link(`${siteConfig.repoUrl}/commit/${run.commit}`, shortCommit(run.commit))
    : 'unknown';
  return `<header class="header">
  <div class="header-top">
    <div>
      <h1>${escapeHtml(siteConfig.title)}</h1>
      <p class="lead">${escapeHtml(siteConfig.description)}</p>
    </div>
    <nav class="actions" aria-label="Project links">
      <a class="button" href="${siteConfig.repoUrl}">GitHub</a>
      <a class="button button-primary" href="report/index.html">Full report</a>
      <button class="button" type="button" id="theme-toggle" hidden>Dark theme</button>
    </nav>
  </div>
  <div class="run run-${run.status}">
    <p class="run-state" data-testid="run-state">${state(...runStates[run.status])}</p>
    <dl class="run-facts">
      <div><dt>Date</dt><dd class="num">${escapeHtml(formatDate(run.startedAt))}</dd></div>
      <div><dt>Firefly III version</dt><dd class="num" data-testid="firefly-version">${escapeHtml(data.fireflyVersion ?? 'unknown')}</dd></div>
      <div><dt>Commit</dt><dd class="mono">${commit}</dd></div>
      ${run.url ? `<div><dt>CI</dt><dd>${link(run.url, 'Run log')}</dd></div>` : ''}
    </dl>
  </div>
</header>`;
}

const footer = `<footer class="footer">
  <p>Author: ${escapeHtml(siteConfig.author.name)}</p>
  <p>Built with AI assistance under my direction. Every change was reviewed before merge.</p>
  <p><a href="${siteConfig.repoUrl}">Source code</a> · <a href="${siteConfig.docs.aiWorkflow}">How AI was used (in Czech)</a></p>
</footer>`;

export function renderPage(data: DashboardData, assets: Assets): string {
  const body = `<a class="skip" href="#content">Skip to content</a>
<div class="container">
${header(data)}
<main id="content">
${kpiSection(data)}
${pyramidSection(data)}
${coverageSection(data)}
${securitySection(data)}
${findingsSection(data)}
${trendSection(data)}
${aboutSection()}
${roadmapSection(data)}
</main>
${footer}
</div>`;
  return document(siteConfig.title, assets, body, assets.pageScript);
}

/** Shown at report/ when the full report is not published. */
export function renderReportPlaceholder(data: DashboardData, assets: Assets): string {
  const explanations: Record<FullReport['reason'], string> = {
    published: '',
    'not-green':
      'The full Playwright report is published only when every test passes, and the latest run ' +
      'was not fully green.',
    sensitive:
      'The automatic check held the report back: it must not contain data that does not belong ' +
      'on a public site.',
    missing: 'No Playwright report is available for the latest run.',
  };
  const explanation = explanations[data.fullReport.reason];
  const body = `<div class="container">
<main class="placeholder card">
  <h1>Full report not published</h1>
  <p>${escapeHtml(explanation)}</p>
  <p>${state(...runStates[data.run.status])}</p>
  <p><a href="../index.html">Back to the dashboard</a>${
    data.run.url ? ` · ${link(data.run.url, 'CI run of these results')}` : ''
  }</p>
</main>
</div>`;
  return document(`Full report – ${siteConfig.title}`, assets, body, '');
}
