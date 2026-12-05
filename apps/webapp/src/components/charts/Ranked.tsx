import Link from 'next/link';
import { CHART, percent } from '@/lib/chart';

/**
 * Ranked horizontal bars for one series. Every value is printed next to its bar, so there is no
 * tooltip to find and color only repeats what the text says.
 */
export function RankedBars({
  title,
  rows,
  emptyLabel,
}: {
  title: string;
  rows: { key: string; label: string; value: number; display?: string; href?: string }[];
  emptyLabel: string;
}) {
  const max = Math.max(0, ...rows.map((r) => r.value));
  return (
    <figure>
      <figcaption className="text-sm font-semibold text-white">{title}</figcaption>
      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-muted">{emptyLabel}</p>
      ) : (
        <ul className="mt-3 space-y-2.5">
          {rows.map((r, i) => {
            const label = r.href ? (
              <Link href={r.href} className="hover:text-iris">
                {r.label}
              </Link>
            ) : (
              r.label
            );
            return (
              <li key={r.key} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 text-sm">
                <span className="truncate text-muted">{label}</span>
                <span className="font-mono tabular-nums text-white">{r.display ?? r.value}</span>
                <span className="col-span-2 mt-1 h-1.5 rounded-full bg-slate">
                  <span
                    className="block h-full origin-left animate-fill rounded-full"
                    style={{
                      width: `${max ? Math.max(2, (r.value / max) * 100) : 0}%`,
                      background: CHART.single,
                      animationDelay: `${i * 60}ms`,
                    }}
                  />
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </figure>
  );
}

/** The headline number: how much of what arrived already has an owner. */
export function AttributionMeter({
  attributed,
  unattributed,
  labels,
}: {
  attributed: number;
  unattributed: number;
  labels: { title: string; attributed: string; unattributed: string; empty: string };
}) {
  const total = attributed + unattributed;
  const share = percent(attributed, total);
  return (
    <figure>
      <figcaption className="text-sm font-semibold text-white">{labels.title}</figcaption>
      {total === 0 ? (
        <p className="mt-3 text-sm text-muted">{labels.empty}</p>
      ) : (
        <>
          <p className="mt-2 font-display text-5xl font-semibold tabular-nums">
            {share}
            <span className="text-2xl text-muted">%</span>
          </p>
          <div
            className="mt-4 flex h-2.5 gap-0.5 overflow-hidden rounded-full"
            role="img"
            aria-label={`${labels.attributed} ${attributed}, ${labels.unattributed} ${unattributed}`}
          >
            {attributed > 0 && (
              <span
                className="animate-fill origin-left rounded-l-full"
                style={{ flexGrow: attributed, background: CHART.attributed }}
              />
            )}
            {unattributed > 0 && (
              <span
                className="animate-fill origin-left rounded-r-full"
                style={{ flexGrow: unattributed, background: CHART.unattributed }}
              />
            )}
          </div>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
            <li className="inline-flex items-center gap-1.5">
              <span
                aria-hidden
                className="h-2.5 w-2.5 rounded-sm"
                style={{ background: CHART.attributed }}
              />
              {labels.attributed}
              <span className="font-medium tabular-nums text-white">{attributed}</span>
            </li>
            <li className="inline-flex items-center gap-1.5">
              <span
                aria-hidden
                className="h-2.5 w-2.5 rounded-sm"
                style={{ background: CHART.unattributed }}
              />
              {labels.unattributed}
              <span className="font-medium tabular-nums text-white">{unattributed}</span>
            </li>
          </ul>
        </>
      )}
    </figure>
  );
}
