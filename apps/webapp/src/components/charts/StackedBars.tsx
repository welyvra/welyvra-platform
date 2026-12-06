'use client';
import { useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import { niceMax, tickIndexes } from '@/lib/chart';

export interface Series {
  key: string;
  label: string;
  color: string;
}
export interface Point {
  key: string;
  label: string;
  values: Record<string, number>;
  /** Extra lines for the tooltip and the table, e.g. volume per asset. */
  notes?: string[];
}

/**
 * Vertical stacked bars drawn with HTML boxes, so text keeps its size at any width and zoom.
 * Keyboard: one tab stop; arrow keys, Home and End move between bars. Every value is also in the
 * legend totals and the table view, so nothing depends on hovering or on color.
 */
export function StackedBars({
  title,
  series,
  points,
  tableLabel,
  emptyLabel,
}: {
  title: string;
  series: Series[];
  points: Point[];
  tableLabel: string;
  emptyLabel?: string;
}) {
  const [active, setActive] = useState<number | null>(null);
  const [focusIndex, setFocusIndex] = useState(Math.max(0, points.length - 1));
  const bars = useRef<(HTMLDivElement | null)[]>([]);
  const totals = points.map((p) => series.reduce((s, x) => s + (p.values[x.key] ?? 0), 0));
  const top = niceMax(Math.max(0, ...totals));
  const ticks = tickIndexes(points.length);
  const empty = totals.every((v) => v === 0);
  const current = active === null ? null : points[active];
  const center = (i: number) => ((i + 0.5) / Math.max(points.length, 1)) * 100;

  function move(e: React.KeyboardEvent, i: number) {
    const next =
      e.key === 'ArrowRight' || e.key === 'ArrowUp'
        ? i + 1
        : e.key === 'ArrowLeft' || e.key === 'ArrowDown'
          ? i - 1
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? points.length - 1
              : null;
    if (e.key === 'Escape') setActive(null);
    if (next === null) return;
    e.preventDefault();
    const target = Math.min(points.length - 1, Math.max(0, next));
    setFocusIndex(target);
    bars.current[target]?.focus();
  }

  return (
    <figure>
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <span className="text-sm font-semibold text-white">{title}</span>
        <ul className="flex flex-wrap gap-x-4 text-xs text-muted">
          {series.map((s) => (
            <li key={s.key} className="inline-flex items-center gap-1.5">
              <span
                aria-hidden
                className="h-2.5 w-2.5 rounded-sm"
                style={{ background: s.color }}
              />
              {s.label}{' '}
              <span className="font-medium tabular-nums text-white">
                {points.reduce((n, p) => n + (p.values[s.key] ?? 0), 0)}
              </span>
            </li>
          ))}
        </ul>
      </figcaption>

      <div className="relative mt-4 pl-8">
        {/* Grid and y labels: recessive, behind the bars. */}
        <div aria-hidden className="absolute inset-y-0 left-0 right-0 h-44">
          {[top, top / 2, 0].map((v, i) => (
            <div
              key={i}
              className={cn(
                'absolute left-8 right-0 border-t border-slate-2',
                v !== 0 && 'border-dashed',
              )}
              style={{ top: `${(1 - v / top) * 100}%` }}
            >
              <span className="absolute -left-8 -top-2 w-6 text-right text-xs tabular-nums text-muted">
                {Number.isInteger(v) ? v : ''}
              </span>
            </div>
          ))}
        </div>

        <div
          role="group"
          aria-label={`${title}. ${tableLabel}`}
          className="relative flex h-44 items-end"
          onPointerLeave={() => setActive(null)}
        >
          {points.map((p, i) => {
            const visible = series.filter((s) => (p.values[s.key] ?? 0) > 0);
            const total = totals[i] ?? 0;
            return (
              <div
                key={p.key}
                ref={(el) => {
                  bars.current[i] = el;
                }}
                role="img"
                tabIndex={i === focusIndex ? 0 : -1}
                aria-label={`${p.label}: ${series.map((s) => `${s.label} ${p.values[s.key] ?? 0}`).join(', ')}${p.notes?.length ? `. ${p.notes.join(', ')}` : ''}`}
                onPointerEnter={() => setActive(i)}
                onFocus={() => {
                  setActive(i);
                  setFocusIndex(i);
                }}
                onBlur={() => setActive(null)}
                onKeyDown={(e) => move(e, i)}
                className={cn(
                  'group flex h-full min-w-0 flex-1 flex-col-reverse items-center rounded-md px-px',
                  active === i && 'bg-white/[0.06]',
                )}
              >
                <div
                  className="flex w-full max-w-7 origin-bottom animate-grow flex-col-reverse gap-0.5"
                  style={{
                    height: `${(total / top) * 100}%`,
                    animationDelay: `${Math.round((i * 400) / points.length)}ms`,
                  }}
                >
                  {visible.map((s, j) => (
                    <div
                      key={s.key}
                      className={cn(
                        'min-h-px w-full',
                        j === visible.length - 1 && 'rounded-t',
                        active === i && 'brightness-125',
                      )}
                      style={{ flexGrow: p.values[s.key], background: s.color }}
                    />
                  ))}
                </div>
              </div>
            );
          })}
          {current && active !== null && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 z-10 min-w-36 -translate-x-1/2 rounded-lg border border-slate-2 bg-midnight px-3 py-2 text-xs shadow-lg"
              style={{ left: `${Math.min(85, Math.max(15, center(active)))}%` }}
            >
              <p className="mb-1 text-muted">{current.label}</p>
              {series.map((s) => (
                <p key={s.key} className="flex items-center gap-2">
                  <span aria-hidden className="h-0.5 w-3 rounded" style={{ background: s.color }} />
                  <span className="font-semibold tabular-nums text-white">
                    {current.values[s.key] ?? 0}
                  </span>
                  <span className="text-muted">{s.label}</span>
                </p>
              ))}
              {current.notes?.map((n) => (
                <p key={n} className="mt-1 font-mono text-muted">
                  {n}
                </p>
              ))}
            </div>
          )}
          {empty && emptyLabel && (
            <p className="absolute inset-0 flex items-center justify-center text-sm text-muted">
              {emptyLabel}
            </p>
          )}
        </div>

        <div aria-hidden className="relative mt-1.5 h-4 text-xs text-muted">
          {ticks.map((i) => (
            <span
              key={i}
              className={cn(
                'absolute whitespace-nowrap',
                i === 0 ? 'left-0' : i === points.length - 1 ? 'right-0' : '-translate-x-1/2',
              )}
              style={i === 0 || i === points.length - 1 ? undefined : { left: `${center(i)}%` }}
            >
              {points[i]?.label}
            </span>
          ))}
        </div>
      </div>

      <details className="mt-3 text-xs text-muted">
        <summary className="inline-flex min-h-6 cursor-pointer items-center hover:text-white">
          {tableLabel}
        </summary>
        <table className="mt-2 w-full text-left">
          <caption className="sr-only">{title}</caption>
          <thead>
            <tr>
              <td />
              {series.map((s) => (
                <th key={s.key} scope="col" className="py-1 text-right font-medium">
                  {s.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {points.map((p) => (
              <tr key={p.key} className="border-t border-slate-2">
                <th scope="row" className="py-1 font-normal">
                  {p.label}
                  {p.notes?.length ? (
                    <span className="ml-2 font-mono">{p.notes.join(' · ')}</span>
                  ) : null}
                </th>
                {series.map((s) => (
                  <td key={s.key} className="py-1 text-right text-white">
                    {p.values[s.key] ?? 0}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
