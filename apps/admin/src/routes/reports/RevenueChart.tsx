import type { SalesReportDto } from '@preppal/shared';
import { useEffect, useId, useState } from 'react';
import { IconLineChart, IconTable } from '../../components/icons';
import { Card, FilterSelect, IconToggle } from '../../components/ui';
import { formatAmount } from '../../lib/site';
import { type Bucket, compactPkr, niceMax, toBuckets } from './ranges';

type Metric = 'revenue' | 'orders';
type View = 'chart' | 'table';
const GRID = [1, 0.75, 0.5, 0.25, 0];
const W = 1000; // SVG user units; the SVG stretches, strokes stay 2px via non-scaling-stroke.
const H = 100;
const metricValue = (b: Bucket, m: Metric) => (m === 'revenue' ? b.revenuePkr : b.orders);

/** True below 640 px wide, where 90 daily points and 7 date labels don't fit. */
function useNarrow() {
  const query = '(max-width: 640px)';
  const [narrow, setNarrow] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setNarrow(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return narrow;
}

/** Monotone cubic path (Fritsch–Carlson): smooth, but never overshoots below zero or above a peak. */
function monotonePath(pts: [number, number][]): string {
  const n = pts.length;
  const first = pts[0];
  if (!first) return '';
  if (n === 1) return `M0,${first[1]} L${W},${first[1]}`;
  const at = (i: number) => pts[i] as [number, number];
  const slope = (i: number) => (at(i + 1)[1] - at(i)[1]) / (at(i + 1)[0] - at(i)[0] || 1);
  const m = pts.map((_, i) => {
    if (i === 0) return slope(0);
    if (i === n - 1) return slope(n - 2);
    const a = slope(i - 1);
    const b = slope(i);
    return a * b <= 0 ? 0 : (3 * (a + b)) / (2 / a + 1 / b + 1 / a + 2 / b);
  });
  let d = `M${first[0]},${first[1]}`;
  for (let i = 0; i < n - 1; i++) {
    const [x0, y0] = at(i);
    const [x1, y1] = at(i + 1);
    const h = (x1 - x0) / 3;
    d += ` C${x0 + h},${y0 + (m[i] ?? 0) * h} ${x1 - h},${y1 - (m[i + 1] ?? 0) * h} ${x1},${y1}`;
  }
  return d;
}

/**
 * Single-series line chart: one hue, one axis, soft area underneath. The metric dropdown swaps the
 * measure instead of plotting two scales. Hover/focus a day for a crosshair and exact numbers; the best
 * point carries a direct label. Table view shows the same numbers.
 */
export function RevenueChart({ daily }: { daily: SalesReportDto['daily'] }) {
  const gradId = useId();
  const [metric, setMetric] = useState<Metric>('revenue');
  const [view, setView] = useState<View>('chart');
  const [hover, setHover] = useState<number | null>(null);
  const narrow = useNarrow();
  const buckets = toBuckets(daily, narrow ? 31 : 92);
  const weekly = buckets.length !== daily.length;
  const n = buckets.length;
  const values = buckets.map((b) => metricValue(b, metric));
  const max = niceMax(Math.max(...values, metric === 'orders' ? 4 : 0));
  const best = values.reduce((bi, v, i, all) => (v > (all[bi] ?? 0) ? i : bi), 0);
  const xPct = (i: number) => (n === 1 ? 50 : (i / (n - 1)) * 100);
  const yPct = (v: number) => 100 - (v / max) * 100;
  const pts: [number, number][] = values.map((v, i) => [(xPct(i) / 100) * W, (yPct(v) / 100) * H]);
  const line = monotonePath(pts);
  const area = line ? `${line} L${W},${H} L0,${H} Z` : '';
  const colW = n === 1 ? 100 : 100 / (n - 1);
  const tickEvery = Math.max(1, Math.ceil(n / (narrow ? 4 : 7)));
  const fmtAxis = (v: number) => (metric === 'revenue' ? compactPkr(v) : String(Math.round(v)));
  const active = hover === null ? null : buckets[hover];
  const total = values.reduce((s, v) => s + v, 0);
  const bestValue = values[best] ?? 0;

  return (
    <Card
      title={metric === 'revenue' ? 'Sales over time' : 'Delivered orders over time'}
      description={`${weekly ? 'Per week' : 'Per delivery day'} · total ${
        metric === 'revenue' ? formatAmount(total) : `${total} orders`
      }`}
      actions={
        <>
          <FilterSelect<Metric>
            label="Show"
            tint={false}
            value={metric}
            onChange={setMetric}
            options={[
              { value: 'revenue', label: 'Sales' },
              { value: 'orders', label: 'Orders' },
            ]}
          />
          <IconToggle<View>
            value={view}
            onChange={setView}
            options={[
              { value: 'chart', label: 'Chart', icon: <IconLineChart width={15} height={15} /> },
              { value: 'table', label: 'Table', icon: <IconTable width={15} height={15} /> },
            ]}
          />
        </>
      }
      bodyClassName="px-5 pt-4 pb-5"
    >
      {view === 'table' ? (
        <div className="max-h-72 overflow-y-auto rounded-xl border border-line">
          <table className="w-full text-[13px]">
            <thead className="sticky top-0 bg-subtle text-left text-xs text-muted">
              <tr>
                <th className="px-3 py-2 font-semibold">{weekly ? 'Week' : 'Day'}</th>
                <th className="px-3 py-2 text-right font-semibold">Orders</th>
                <th className="px-3 py-2 text-right font-semibold">Sales</th>
              </tr>
            </thead>
            <tbody>
              {buckets.map((b) => (
                <tr key={b.key} className="border-t border-line">
                  <td className="px-3 py-1.5 text-ink">{b.label}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums">{b.orders}</td>
                  <td className="px-3 py-1.5 text-right font-semibold tabular-nums">
                    {formatAmount(b.revenuePkr)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3">
          {/* Y axis */}
          <div className="relative h-56 w-11 text-right text-[11px] text-faint tabular-nums">
            {GRID.map((g) => (
              <span
                key={g}
                className="absolute right-0 -translate-y-1/2"
                style={{ top: `${(1 - g) * 100}%` }}
              >
                {fmtAxis(max * g)}
              </span>
            ))}
          </div>

          {/* Plot */}
          <div className="relative mr-1 h-56">
            {GRID.map((g) => (
              <span
                key={g}
                className={`pointer-events-none absolute inset-x-0 border-t ${g === 0 ? 'border-line-strong' : 'border-dashed border-line'}`}
                style={{ top: `${(1 - g) * 100}%` }}
              />
            ))}
            <svg
              viewBox={`0 0 ${W} ${H}`}
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
              aria-hidden
            >
              <defs>
                <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--color-forest)" stopOpacity="0.2" />
                  <stop offset="100%" stopColor="var(--color-forest)" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d={area} fill={`url(#${gradId})`} />
              <path
                d={line}
                fill="none"
                stroke="var(--color-forest)"
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            </svg>

            {/* Best point: direct label + marker (hidden while hovering). */}
            {hover === null && bestValue > 0 && (
              <>
                <span
                  className="pointer-events-none absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-forest ring-2 ring-surface"
                  style={{ left: `${xPct(best)}%`, top: `${yPct(bestValue)}%` }}
                />
                <span
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-full pb-1.5 text-[11px] font-semibold whitespace-nowrap text-ink-soft"
                  style={{ left: `${xPct(best)}%`, top: `${yPct(bestValue)}%` }}
                >
                  Best: {metric === 'revenue' ? compactPkr(bestValue) : `${bestValue} orders`}
                </span>
              </>
            )}

            {/* Crosshair, marker and tooltip for the hovered point. */}
            {active && hover !== null && (
              <>
                <span
                  className="pointer-events-none absolute inset-y-0 border-l border-dashed border-ink/30"
                  style={{ left: `${xPct(hover)}%` }}
                />
                <span
                  className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-forest ring-[3px] ring-surface"
                  style={{ left: `${xPct(hover)}%`, top: `${yPct(values[hover] ?? 0)}%` }}
                />
                <div
                  className="pointer-events-none absolute top-1 z-10 w-max rounded-xl bg-ink px-3 py-2 text-white shadow-pop"
                  style={
                    xPct(hover) > 60
                      ? { right: `${100 - xPct(hover)}%`, marginRight: 10 }
                      : { left: `${xPct(hover)}%`, marginLeft: 10 }
                  }
                >
                  <div className="text-[11px] text-white/70">{active.label}</div>
                  <div className="text-[14px] font-bold tabular-nums">{formatAmount(active.revenuePkr)}</div>
                  <div className="text-[11px] text-white/80 tabular-nums">
                    {active.orders} order{active.orders === 1 ? '' : 's'} delivered
                  </div>
                </div>
              </>
            )}

            {/* Invisible hit columns centred on each point: hover, tap or tab through the days. */}
            {buckets.map((b, i) => (
              <button
                key={b.key}
                type="button"
                aria-label={`${b.label}: ${formatAmount(b.revenuePkr)}, ${b.orders} orders`}
                className="absolute inset-y-0 cursor-crosshair outline-none"
                style={{
                  left: `${Math.max(0, xPct(i) - colW / 2)}%`,
                  width: `${Math.min(xPct(i) + colW / 2, 100) - Math.max(0, xPct(i) - colW / 2)}%`,
                }}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
              />
            ))}
          </div>

          {/* X axis */}
          <div />
          <div className="relative mt-2 mr-1 h-4 text-[11px] text-faint">
            {buckets.map((b, i) =>
              i % tickEvery === 0 ? (
                <span
                  key={b.key}
                  className={`absolute whitespace-nowrap ${i === 0 ? '' : i === n - 1 ? '-translate-x-full' : '-translate-x-1/2'}`}
                  style={{ left: `${xPct(i)}%` }}
                >
                  {weekly ? b.label.split(' – ')[0] : b.label.replace(/^\w+ /, '')}
                </span>
              ) : null,
            )}
          </div>
        </div>
      )}
    </Card>
  );
}
