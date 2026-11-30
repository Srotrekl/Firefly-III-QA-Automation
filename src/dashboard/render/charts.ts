// Charts as inline SVG. The numbers they show are always written next to them as text.
import { escapeHtml } from './html.ts';

/** A layer of the pyramid: centred, as wide as its share of the largest layer. */
export function pyramidBar(tests: number, largest: number): string {
  if (tests === 0 || largest === 0) {
    return `<svg class="pyramid-bar" aria-hidden="true"><rect class="bar-empty" x="47%" y="1" width="6%" height="30" rx="4"/></svg>`;
  }
  // every layer gets a small base width, otherwise a layer with a few tests would disappear
  const base = 3;
  const width = base + (100 - base) * (tests / largest);
  return `<svg class="pyramid-bar" aria-hidden="true"><rect class="bar" x="${((100 - width) / 2).toFixed(2)}%" width="${width.toFixed(2)}%" height="32" rx="4"/></svg>`;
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
