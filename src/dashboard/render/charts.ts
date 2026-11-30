// Charts as inline SVG. The numbers they show are always written next to them as text.
import { escapeHtml } from './html.ts';

/**
 * A layer of the pyramid: a centred bar that grows with the number of tests. The scale is
 * logarithmic, so that a layer with a few tests is still visible next to one with hundreds.
 */
export function pyramidBar(id: string, tests: number, largest: number): string {
  if (tests === 0 || largest === 0) {
    return `<svg class="pyramid-bar" aria-hidden="true"><rect class="bar-empty" data-testid="bar-${id}" x="47%" y="1" width="6%" height="30" rx="4"/></svg>`;
  }
  const smallest = 8;
  const width = smallest + (100 - smallest) * (Math.log1p(tests) / Math.log1p(largest));
  return `<svg class="pyramid-bar" aria-hidden="true"><rect class="bar" data-testid="bar-${id}" x="${((100 - width) / 2).toFixed(2)}%" width="${width.toFixed(2)}%" height="32" rx="4"/></svg>`;
}

/** Progress bar: part of a total. */
export function meter(part: number, total: number): string {
  const width = total === 0 ? 0 : (part / total) * 100;
  const fill =
    width === 0
      ? ''
      : `<rect class="bar meter-fill" width="${width.toFixed(2)}%" height="8" rx="4"/>`;
  return `<svg class="meter" aria-hidden="true"><rect class="meter-track" width="100%" height="8" rx="4"/>${fill}</svg>`;
}

export interface SparkPoint {
  /** null: the run has no value, for example no test finished */
  value: number | null;
  /** read in the tooltip */
  label: string;
}

/** A line through the runs, oldest on the left. Points carry the text of the tooltip. */
export function sparkline(
  name: string,
  points: SparkPoint[],
  [low, high]: [number, number],
): string {
  const placed = points.flatMap((point, index) => {
    if (point.value === null) {
      return [];
    }
    const x = points.length === 1 ? 50 : (index / (points.length - 1)) * 100;
    const y = high === low ? 50 : 100 - ((point.value - low) / (high - low)) * 100;
    return [{ x: x.toFixed(2), y: y.toFixed(2), label: point.label }];
  });
  const line =
    placed.length > 1
      ? `<polyline points="${placed.map((point) => `${point.x},${point.y}`).join(' ')}" />`
      : '';
  const dots = placed
    .map(
      (point, index) =>
        `<circle class="dot${index === placed.length - 1 ? ' dot-latest' : ''}" cx="${point.x}%" cy="${point.y}%" r="4" data-x="${point.x}" data-label="${escapeHtml(point.label)}"/>`,
    )
    .join('');
  return `<div class="plot" role="group" tabindex="0" data-chart aria-label="${escapeHtml(
    `${name}, ${placed.length} runs. Use the left and right arrow keys to read single runs.`,
  )}">
  <svg class="spark" aria-hidden="true">
    <svg class="spark-line" width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">${line}</svg>
    ${dots}
  </svg>
  <p class="tooltip" role="status" hidden></p>
</div>`;
}
