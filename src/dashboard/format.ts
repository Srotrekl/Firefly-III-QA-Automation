// How numbers and dates are written on the page.

export const noValue = '—';

/** Rounds down, so that "100%" is shown only when really every test passed. */
export function formatPercent(value: number | null): string {
  if (value === null) {
    return noValue;
  }
  return `${Math.floor(value * 10) / 10}%`;
}

export function formatDuration(milliseconds: number | null): string {
  if (milliseconds === null) {
    return noValue;
  }
  const seconds = Math.round(milliseconds / 1000);
  return seconds < 60 ? `${seconds}s` : `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
}

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'UTC',
});

export function formatDate(iso: string | null): string {
  const time = iso === null ? Number.NaN : Date.parse(iso);
  return Number.isNaN(time) ? noValue : `${dateFormat.format(time)} UTC`;
}

export function shortCommit(commit: string | null): string {
  return commit ? commit.slice(0, 7) : 'unknown';
}

export function plural(count: number, word: string, many = `${word}s`): string {
  return `${count} ${count === 1 ? word : many}`;
}
