'use client';
import { useState } from 'react';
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

const W = 640;
const H = 180;
const PAD = { top: 12, bottom: 22, left: 28 };
const GAP = 2;

/** Rect with rounded top corners only: data ends are rounded, the baseline stays square. */
function topRounded(x: number, y: number, w: number, h: number, r: number): string {
  const rr = Math.min(r, w / 2, h);
  return `M${x},${y + h}V${y + rr}Q${x},${y} ${x + rr},${y}H${x + w - rr}Q${x + w},${y} ${x + w},${y + rr}V${y + h}Z`;
}

/**
 * Vertical stacked bars with a per-bar tooltip (hover and keyboard focus), a legend with totals
 * and a table view, so no value depends on color or on hovering.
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
  const totals = points.map((p) => series.reduce((s, x) => s + (p.values[x.key] ?? 0), 0));
  const top = niceMax(Math.max(0, ...totals));
  const plotH = H - PAD.top - PAD.bottom;
  const slot = (W - PAD.left) / Math.max(points.length, 1);
  const barW = Math.max(4, Math.min(28, slot * 0.6));
  const y = (v: number) => (v / top) * plotH;
  const ticks = tickIndexes(points.length);
  const empty = totals.every((v) => v === 0);
  const current = active === null ? null : points[active];

  return (
    <figure className="relative">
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

      <div className="relative mt-3">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="h-auto w-full overflow-visible"
          role="group"
          aria-label={title}
          onPointerLeave={() => setActive(null)}
        >
          {[0, top / 2, top].map((v) => (
            <g key={v}>
              <line
                x1={PAD.left}
                x2={W}
                y1={PAD.top + plotH - y(v)}
                y2={PAD.top + plotH - y(v)}
                className="stroke-slate-2"
                strokeWidth={1}
                strokeDasharray={v === 0 ? undefined : '2 4'}
              />
              <text
                x={PAD.left - 6}
                y={PAD.top + plotH - y(v) + 3}
                textAnchor="end"
                className="fill-muted text-[10px] tabular-nums"
              >
                {Number.isInteger(v) ? v : ''}
              </text>
            </g>
          ))}
          {points.map((p, i) => {
            const cx = PAD.left + slot * i + slot / 2;
            let base = PAD.top + plotH;
            const visible = series.filter((s) => (p.values[s.key] ?? 0) > 0);
            return (
              <g
                key={p.key}
                tabIndex={0}
                role="img"
                aria-label={`${p.label}: ${series.map((s) => `${s.label} ${p.values[s.key] ?? 0}`).join(', ')}`}
                onPointerEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
                className="cursor-default outline-none"
              >
                <rect
                  x={cx - slot / 2}
                  y={PAD.top}
                  width={slot}
                  height={plotH}
                  fill="transparent"
                />
                {active === i && (
                  <rect
                    x={cx - slot / 2 + 1}
                    y={PAD.top}
                    width={slot - 2}
                    height={plotH}
                    rx={4}
                    className="fill-white/[0.04]"
                  />
                )}
                {visible.map((s, j) => {
                  const h = y(p.values[s.key] ?? 0);
                  const gap = j < visible.length - 1 ? GAP : 0;
                  base -= h;
                  const isTop = j === visible.length - 1;
                  return isTop ? (
                    <path
                      key={s.key}
                      d={topRounded(cx - barW / 2, base, barW, Math.max(h - gap, 1), 4)}
                      fill={s.color}
                      className="animate-settle"
                      style={{ animationDelay: `${Math.round((i * 400) / points.length)}ms` }}
                    />
                  ) : (
                    <rect
                      key={s.key}
                      x={cx - barW / 2}
                      y={base + gap}
                      width={barW}
                      height={Math.max(h - gap, 1)}
                      fill={s.color}
                      className="animate-settle"
                      style={{ animationDelay: `${Math.round((i * 400) / points.length)}ms` }}
                    />
                  );
                })}
                {ticks.includes(i) && (
                  <text x={cx} y={H - 6} textAnchor="middle" className="fill-muted text-[10px]">
                    {p.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
        {empty && emptyLabel && (
          <p className="absolute inset-0 flex items-center justify-center text-sm text-muted">
            {emptyLabel}
          </p>
        )}
        {current && active !== null && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 z-10 min-w-36 -translate-x-1/2 rounded-lg border border-slate-2 bg-midnight/95 px-3 py-2 text-xs shadow-lg"
            style={{
              left: `${Math.min(88, Math.max(12, ((PAD.left + slot * active + slot / 2) / W) * 100))}%`,
            }}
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
              <p key={n} className="mt-1 font-mono text-[11px] text-muted">
                {n}
              </p>
            ))}
          </div>
        )}
      </div>

      <details className="mt-2 text-xs text-muted">
        <summary className="cursor-pointer hover:text-white">{tableLabel}</summary>
        <table className="mt-2 w-full text-left">
          <thead>
            <tr>
              <th className="py-1 font-medium" />
              {series.map((s) => (
                <th key={s.key} className="py-1 text-right font-medium">
                  {s.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {points.map((p) => (
              <tr key={p.key} className="border-t border-slate-2">
                <td className="py-1">
                  {p.label}
                  {p.notes?.length ? (
                    <span className="ml-2 font-mono text-[11px]">{p.notes.join(' · ')}</span>
                  ) : null}
                </td>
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
