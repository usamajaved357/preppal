import { ORDER_STATUS_LABEL, type SalesReportDto } from '@preppal/shared';
import type { ReactNode } from 'react';
import { IconBox, IconCash, IconOrders, IconPin } from '../../components/icons';
import { Avatar, Badge, Card } from '../../components/ui';
import { formatAmount } from '../../lib/site';

const pct = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);

/** Thin single-hue bar showing share of the leader. */
const ShareBar = ({ value, max }: { value: number; max: number }) => (
  <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-stone-soft">
    <span
      className="block h-full rounded-full bg-forest"
      style={{ width: `${max ? Math.max(2, (value / max) * 100) : 0}%` }}
    />
  </span>
);

const Empty = ({ children }: { children: ReactNode }) => (
  <p className="py-8 text-center text-sm text-muted">{children}</p>
);

export function TopProducts({ rows, revenue }: { rows: SalesReportDto['products']; revenue: number }) {
  const top = rows[0]?.revenuePkr ?? 0;
  return (
    <Card
      icon={<IconBox width={18} height={18} />}
      tone="amber"
      title="Best sellers"
      description="Product sales from delivered orders (delivery fees not included)"
    >
      {rows.length === 0 ? (
        <Empty>No delivered orders in this period.</Empty>
      ) : (
        <ol className="flex flex-col gap-3.5">
          {rows.map((p, i) => (
            <li key={p.productId} className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto] items-start gap-3">
              <span className="pt-0.5 text-[13px] font-bold text-faint tabular-nums">{i + 1}</span>
              <span className="min-w-0">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="truncate text-sm font-semibold text-ink">{p.name}</span>
                  <span className="shrink-0 text-xs text-muted tabular-nums">{p.qty} sold</span>
                </span>
                <ShareBar value={p.revenuePkr} max={top} />
              </span>
              <span className="w-24 text-right">
                <span className="block text-sm font-bold text-ink tabular-nums">
                  {formatAmount(p.revenuePkr)}
                </span>
                <span className="block text-[11px] text-faint tabular-nums">
                  {pct(p.revenuePkr, revenue)}% of sales
                </span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}

export function Areas({ rows }: { rows: SalesReportDto['areas'] }) {
  const top = rows[0]?.revenuePkr ?? 0;
  const total = rows.reduce((s, r) => s + r.revenuePkr, 0);
  return (
    <Card icon={<IconPin width={18} height={18} />} tone="sky" title="Sales by area">
      {rows.length === 0 ? (
        <Empty>No delivered orders in this period.</Empty>
      ) : (
        <ul className="flex flex-col gap-3.5">
          {rows.map((a) => (
            <li key={a.areaName}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="truncate font-semibold text-ink">{a.areaName}</span>
                <span className="shrink-0 tabular-nums">
                  <span className="text-xs text-muted">{a.orders} orders · </span>
                  <strong className="text-ink">{formatAmount(a.revenuePkr)}</strong>
                  <span className="ml-1.5 text-xs text-faint">{pct(a.revenuePkr, total)}%</span>
                </span>
              </div>
              <ShareBar value={a.revenuePkr} max={top} />
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function RiderCash({ rows }: { rows: SalesReportDto['riders'] }) {
  const outstanding = rows.reduce((s, r) => s + r.cashPkr - r.collectedPkr, 0);
  return (
    <Card
      icon={<IconCash width={18} height={18} />}
      tone="clay"
      title="Cash by rider"
      description={
        outstanding > 0
          ? `${formatAmount(outstanding)} delivered but not yet marked as collected`
          : 'All cash from delivered orders is marked as collected'
      }
      bodyClassName="px-2 pb-3 pt-2"
    >
      {rows.length === 0 ? (
        <Empty>No deliveries in this period.</Empty>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[420px] text-sm">
            <thead className="text-left text-xs text-muted">
              <tr>
                <th className="px-3 py-2 font-semibold">Rider</th>
                <th className="px-3 py-2 text-right font-semibold">Delivered</th>
                <th className="px-3 py-2 text-right font-semibold">Cash due</th>
                <th className="px-3 py-2 text-right font-semibold">Still to collect</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const left = r.cashPkr - r.collectedPkr;
                return (
                  <tr key={r.riderId ?? 'none'} className="border-t border-line">
                    <td className="px-3 py-2.5">
                      <span className="flex items-center gap-2.5">
                        <Avatar name={r.name} className="!h-8 !w-8 !rounded-full !text-[11px]" />
                        <span className={`font-semibold ${r.riderId ? 'text-ink' : 'text-muted'}`}>
                          {r.name}
                        </span>
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{r.delivered}</td>
                    <td className="px-3 py-2.5 text-right font-semibold whitespace-nowrap tabular-nums">
                      {formatAmount(r.cashPkr)}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      {left > 0 ? (
                        <Badge tone="amber">{formatAmount(left)}</Badge>
                      ) : (
                        <span className="text-xs font-semibold text-forest">✓ Collected</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

export function Outcomes({ rows }: { rows: SalesReportDto['statuses'] }) {
  const total = rows.reduce((s, r) => s + r.count, 0);
  const get = (st: string) => rows.find((r) => r.status === st)?.count ?? 0;
  const open = total - get('delivered') - get('cancelled') - get('failed_delivery');
  const lines = [
    { label: 'Delivered', n: get('delivered'), tone: 'green' as const },
    { label: 'Cancelled', n: get('cancelled'), tone: 'rose' as const },
    { label: ORDER_STATUS_LABEL.failed_delivery, n: get('failed_delivery'), tone: 'amber' as const },
    { label: 'Still in progress', n: open, tone: 'sky' as const },
  ];
  return (
    <Card
      icon={<IconOrders width={18} height={18} />}
      tone="plum"
      title="Order outcomes"
      description={`${total} order${total === 1 ? '' : 's'} with a delivery day in this period`}
    >
      <ul className="flex flex-col divide-y divide-line">
        {lines.map((l) => (
          <li key={l.label} className="flex items-center justify-between gap-3 py-2.5 text-sm">
            <Badge tone={l.tone} dot>
              {l.label}
            </Badge>
            <span className="tabular-nums">
              <strong className="text-ink">{l.n}</strong>
              <span className="ml-2 inline-block w-10 text-right text-xs text-faint">{pct(l.n, total)}%</span>
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
