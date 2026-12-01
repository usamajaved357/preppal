import type { SalesReportDto } from '@preppal/shared';
import { useEffect, useState } from 'react';
import { IconChart } from '../../components/icons';
import { Card, Segmented } from '../../components/ui';
import { formatAmount } from '../../lib/site';
import { type Bucket, compactPkr, niceMax, toBuckets } from './ranges';

type Metric = 'revenue' | 'orders';
type View = 'chart' | 'table';
const GRID = [1, 0.75, 0.5, 0.25, 0];
/** True below 640 px wide, where 90 daily bars and 7 date labels don't fit. */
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

const metricValue = (b: Bucket, m: Metric) => (m === 'revenue' ? b.revenuePkr : b.orders);

/**
 * Single-series bar chart (one hue, one axis). Metric switch swaps the measure rather than plotting two
 * scales. Hover or tap a column for the exact numbers; the busiest bucket gets a direct label.
 */
export function RevenueChart({ daily }: { daily: SalesReportDto['daily'] }) {
  const [metric, setMetric] = useState<Metric>('revenue');
  const [view, setView] = useState<View>('chart');
  const [hover, setHover] = useState<number | null>(null);
  const narrow = useNarrow();
  const buckets = toBuckets(daily, narrow ? 31 : 92);
  const weekly = buckets.length !== daily.length;
  const max = niceMax(Math.max(...buckets.map((b) => metricValue(b, metric)), metric === 'orders' ? 4 : 0));
  const best = buckets.reduce(
    (bi, b, i, all) => (metricValue(b, metric) > metricValue(all[bi] as Bucket, metric) ? i : bi),
    0,
  );
  const tickEvery = Math.max(1, Math.ceil(buckets.length / (narrow ? 4 : 7)));
  const fmtAxis = (v: number) => (metric === 'revenue' ? compactPkr(v) : String(Math.round(v)));
  const active = hover === null ? null : buckets[hover];

  return (
    <Card
      icon={<IconChart width={18} height={18} />}
      tone="green"
      title={metric === 'revenue' ? 'Sales' : 'Delivered orders'}
      description={`${weekly ? 'Per week' : 'Per delivery day'} · delivered orders only`}
      actions={
        <>
          <Segmented
            value={metric}
            onChange={setMetric}
            options={[
              { value: 'revenue', label: 'Sales' },
              { value: 'orders', label: 'Orders' },
            ]}
          />
          <Segmented
            value={view}
            onChange={setView}
            options={[
              { value: 'chart', label: 'Chart' },
              { value: 'table', label: 'Table' },
            ]}
          />
        </>
      }
    >
      {view === 'table' ? (
        <div className="max-h-80 overflow-y-auto rounded-xl border border-line">
          <table className="w-full text-sm">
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
                  <td className="px-3 py-2 text-ink">{b.label}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{b.orders}</td>
                  <td className="px-3 py-2 text-right font-semibold tabular-nums">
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
          <div className="relative h-64 w-12 text-right text-[11px] text-faint tabular-nums">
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
          <div className="relative h-64">
            {GRID.map((g) => (
              <span
                key={g}
                className={`pointer-events-none absolute inset-x-0 border-t ${g === 0 ? 'border-line-strong' : 'border-dashed border-line'}`}
                style={{ top: `${(1 - g) * 100}%` }}
              />
            ))}
            <div className="absolute inset-0 flex items-end gap-[2px]">
              {buckets.map((b, i) => {
                const v = metricValue(b, metric);
                const h = (v / max) * 100;
                const dim = hover !== null && hover !== i;
                return (
                  <button
                    key={b.key}
                    type="button"
                    aria-label={`${b.label}: ${formatAmount(b.revenuePkr)}, ${b.orders} orders`}
                    className="relative flex h-full min-w-0 flex-1 cursor-default items-end outline-none"
                    onMouseEnter={() => setHover(i)}
                    onMouseLeave={() => setHover(null)}
                    onFocus={() => setHover(i)}
                    onBlur={() => setHover(null)}
                  >
                    <span
                      className={`block w-full rounded-t-[4px] transition-[opacity,background-color] duration-150 ${
                        hover === i ? 'bg-forest-deep' : 'bg-forest'
                      } ${dim ? 'opacity-45' : ''}`}
                      style={{ height: v ? `max(${h}%, 3px)` : 0 }}
                    />
                    {i === best && v > 0 && hover === null && (
                      <span
                        className="pointer-events-none absolute left-1/2 -translate-x-1/2 -translate-y-full pb-1 text-[11px] font-semibold whitespace-nowrap text-ink-soft"
                        style={{ bottom: `${h}%` }}
                      >
                        {metric === 'revenue' ? compactPkr(v) : `${v} orders`}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {active && hover !== null && (
              <div
                className="pointer-events-none absolute top-2 z-10 w-max min-w-40 rounded-xl bg-ink px-3 py-2 text-white shadow-pop"
                style={
                  hover / buckets.length > 0.6
                    ? { right: `${100 - ((hover + 0.5) / buckets.length) * 100}%`, marginRight: 8 }
                    : { left: `${((hover + 0.5) / buckets.length) * 100}%`, marginLeft: 8 }
                }
              >
                <div className="text-xs text-white/70">{active.label}</div>
                <div className="mt-0.5 text-[15px] font-bold tabular-nums">
                  {formatAmount(active.revenuePkr)}
                </div>
                <div className="text-xs text-white/80 tabular-nums">
                  {active.orders} order{active.orders === 1 ? '' : 's'} delivered
                </div>
              </div>
            )}
          </div>

          {/* X axis */}
          <div />
          <div className="relative mt-2 h-4 text-[11px] text-faint">
            {buckets.map((b, i) =>
              i % tickEvery === 0 ? (
                <span
                  key={b.key}
                  className="absolute -translate-x-1/2 whitespace-nowrap"
                  style={{ left: `${((i + 0.5) / buckets.length) * 100}%` }}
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
