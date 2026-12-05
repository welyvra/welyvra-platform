/**
 * Chart colors, validated with the dataviz palette checker against the panel surface (#121930,
 * dark mode): lightness band, chroma, CVD separation and contrast all pass. The brand mint and
 * warning are too light to tell apart as fills, so charts use these deeper steps of the same hues.
 * Matched/differences is 7.4 ΔE for deutan vision: every chart that uses it also has a legend
 * with counts and a table view, so color is never the only cue.
 */
export const CHART = {
  attributed: '#2fb38f',
  unattributed: '#d98a1f',
  matched: '#2fb38f',
  differences: '#e0565b',
  single: '#8a7cff',
} as const;

/** Smallest "nice" number (1, 2, 5 × 10^n) at or above `value`, so the axis top is readable. */
export function niceMax(value: number): number {
  if (value <= 0) return 1;
  const power = 10 ** Math.floor(Math.log10(value));
  for (const step of [1, 2, 5, 10]) if (step * power >= value) return step * power;
  return 10 * power;
}

/** Indexes of the x labels to print: first, last, and evenly spaced ones in between. */
export function tickIndexes(count: number, max = 5): number[] {
  if (count <= 0) return [];
  if (count <= max) return Array.from({ length: count }, (_, i) => i);
  const out = new Set<number>();
  for (let i = 0; i < max; i++) out.add(Math.round((i * (count - 1)) / (max - 1)));
  return [...out];
}

/** "2026-12-05" -> "Dec 5" / "5 dic", in UTC so the label matches the API's UTC day. */
export function dayLabel(date: string, locale: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString(locale, {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

/** Share as a whole percent that never rounds a non-zero part to 0 or a partial whole to 100. */
export function percent(part: number, total: number): number {
  if (total <= 0 || part <= 0) return 0;
  if (part >= total) return 100;
  return Math.min(99, Math.max(1, Math.round((part / total) * 100)));
}
