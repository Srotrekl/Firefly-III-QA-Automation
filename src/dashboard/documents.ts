// Reads the project documents the dashboard shows. Every function takes the text of a file.
import type { Finding, RoadmapPhase, RoadmapStatus } from './model.ts';

export interface Requirement {
  id: string;
  area: string;
  /** at least one automated test is listed in the matrix */
  covered: boolean;
}

function cells(row: string): string[] {
  return row
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .map((cell) => cell.trim());
}

/** Rows "| REQ-XXX-01 | priority | scenarios | automated test |" of TRACEABILITY.md. */
export function parseTraceability(markdown: string): Requirement[] {
  const requirements: Requirement[] = [];
  for (const line of markdown.split('\n')) {
    const row = cells(line);
    const match = /^REQ-([A-Z]+)-\d+$/.exec(row[0]);
    if (match && row.length >= 4) {
      requirements.push({ id: row[0], area: match[1], covered: !/^[–-]?$/.test(row[3]) });
    }
  }
  return requirements;
}

const findingTypes: Record<string, string> = {
  bug: 'Bug',
  pozorování: 'Observation',
  otázka: 'Question',
  security: 'Security',
};

const severities: Record<string, string> = {
  nízká: 'Low',
  střední: 'Medium',
  vysoká: 'High',
  kritická: 'Critical',
};

const reportStatuses: Record<string, string> = {
  ne: 'Not reported yet',
  ano: 'Reported',
  opraveno: 'Fixed',
};

/**
 * The summary table of FINDINGS.md. Columns are found by their header, so their order may change.
 * The status cell may be a link to the report: "[ano](https://…)".
 */
export function parseFindings(markdown: string): Finding[] {
  const lines = markdown.split('\n');
  const headerIndex = lines.findIndex((line) => /^\|\s*ID\s*\|/.test(line));
  if (headerIndex === -1) {
    return [];
  }
  const header = cells(lines[headerIndex]).map((name) => name.toLowerCase());
  const column = (start: string): number => header.findIndex((name) => name.startsWith(start));
  const columns = {
    titleCs: column('název'),
    titleEn: column('title'),
    type: column('typ'),
    severity: column('závažnost'),
    report: column('nahlášen'),
  };

  const findings: Finding[] = [];
  // the header is followed by the separator line and then by the rows
  for (const line of lines.slice(headerIndex + 2)) {
    if (!line.startsWith('|')) {
      break;
    }
    const row = cells(line);
    if (!/^F-\d+$/.test(row[0])) {
      continue;
    }
    const value = (index: number): string => (index === -1 ? '' : (row[index] ?? ''));
    const english = value(columns.titleEn).replaceAll('`', '');
    const link = /^\[(.+)\]\((https:\/\/[^)\s]+)\)$/.exec(value(columns.report));
    const status = (link ? link[1] : value(columns.report)).toLowerCase();
    const type = value(columns.type).toLowerCase();
    const severity = value(columns.severity).toLowerCase();
    findings.push({
      id: row[0],
      title: english || value(columns.titleCs).replaceAll('`', '') || row[0],
      titleLanguage: english ? 'en' : 'cs',
      type: findingTypes[type] ?? 'Other',
      severity: severities[severity] ?? 'Not rated',
      reportStatus: reportStatuses[status] ?? 'Report status unknown',
      reportUrl: link ? link[2] : null,
    });
  }
  return findings;
}

const roadmapStatuses: readonly RoadmapStatus[] = ['done', 'in-progress', 'planned'];

/** docs/roadmap.json. Entries with a missing or unknown field are left out. */
export function parseRoadmap(json: string): RoadmapPhase[] {
  const value: unknown = JSON.parse(json);
  if (!Array.isArray(value)) {
    return [];
  }
  return (value as Partial<RoadmapPhase>[]).filter(
    (entry): entry is RoadmapPhase =>
      typeof entry?.phase === 'number' &&
      typeof entry.title === 'string' &&
      typeof entry.summary === 'string' &&
      roadmapStatuses.includes(entry.status as RoadmapStatus),
  );
}
