// The trend: results of the last runs, kept in history.json on the published site.
import type { HistoryEntry } from './model.ts';

export const historyLimit = 30;
/** Fewer runs than this show no chart: a line through one or two points says little. */
export const trendMinimum = 3;

function isEntry(value: unknown): value is HistoryEntry {
  const entry = value as Partial<HistoryEntry> | null;
  return (
    typeof entry?.id === 'string' &&
    typeof entry.startedAt === 'string' &&
    !Number.isNaN(Date.parse(entry.startedAt)) &&
    typeof entry.status === 'string' &&
    typeof entry.tests === 'number' &&
    typeof entry.passed === 'number' &&
    (entry.passRate === null || typeof entry.passRate === 'number') &&
    typeof entry.durationMs === 'number'
  );
}

/** Returns the usable entries of a history file. A broken file means an empty history. */
export function parseHistory(json: string): HistoryEntry[] {
  try {
    const value: unknown = JSON.parse(json);
    return Array.isArray(value) ? value.filter(isEntry) : [];
  } catch {
    return [];
  }
}

/** Adds the new run (a repeated run replaces the older one) and keeps the newest ones. */
export function appendRun(history: HistoryEntry[], run: HistoryEntry | null): HistoryEntry[] {
  const all = run ? [...history.filter((entry) => entry.id !== run.id), run] : history;
  return [...all]
    .sort((first, second) => Date.parse(first.startedAt) - Date.parse(second.startedAt))
    .slice(-historyLimit);
}
