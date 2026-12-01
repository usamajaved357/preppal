import { businessNow, pctChange, type SalesReportDto } from '@preppal/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { IconBox, IconCash, IconDownload, IconOrders, IconTag, IconUsers } from '../../components/icons';
import { Button, ErrorNote, FilterSelect, Input, PageHeader, Skeleton, StatStrip } from '../../components/ui';
import { get } from '../../lib/api';
import { formatAmount } from '../../lib/site';
import { Areas, Outcomes, RiderCash, TopProducts } from './Breakdowns';
import { RevenueChart } from './RevenueChart';
import { presetRange, RANGE_OPTIONS, type RangeKey, rangeLabel } from './ranges';

/** ▲/▼ change vs the previous period. Arrow + sign, so it never relies on colour alone. */
function Delta({ now, before, label }: { now: number; before: number; label: string }) {
  const p = pctChange(now, before);
  if (p === null) return <span className="text-faint">New this period</span>;
  if (p === 0) return <span className="text-faint">Same as {label}</span>;
  const up = p > 0;
  return (
    <span className={up ? 'font-semibold text-forest' : 'font-semibold text-rose-ink'}>
      {up ? '▲' : '▼'} {Math.abs(p)}% <span className="font-normal text-faint">vs {label}</span>
    </span>
  );
}

function toCsv(r: SalesReportDto): string {
  const rows: (string | number)[][] = [
    ['Preppal sales report', `${r.from} to ${r.to}`],
    [],
    ['Day', 'Delivered orders', 'Sales (PKR)'],
    ...r.daily.map((d) => [d.date, d.orders, d.revenuePkr]),
    [],
    ['Product', 'Qty sold', 'Sales (PKR)'],
    ...r.products.map((p) => [p.name, p.qty, p.revenuePkr]),
    [],
    ['Area', 'Orders', 'Sales (PKR)'],
    ...r.areas.map((a) => [a.areaName, a.orders, a.revenuePkr]),
  ];
  return rows.map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
}

function download(r: SalesReportDto) {
  const url = URL.createObjectURL(new Blob([toCsv(r)], { type: 'text/csv' }));
  const a = Object.assign(document.createElement('a'), {
    href: url,
    download: `preppal-sales-${r.from}-to-${r.to}.csv`,
  });
  a.click();
  URL.revokeObjectURL(url);
}

export function ReportsPage() {
  const today = businessNow().date;
  const [key, setKey] = useState<RangeKey>('30d');
  const [custom, setCustom] = useState(() => presetRange('30d', today));
  const range = key === 'custom' ? custom : presetRange(key, today);
  const valid = range.from <= range.to;

  const report = useQuery({
    queryKey: ['reports', range.from, range.to],
    queryFn: () => get<SalesReportDto>(`/admin/reports/sales?from=${range.from}&to=${range.to}`),
    enabled: valid,
    placeholderData: keepPreviousData,
  });
  const r = report.data;
  const vs =
    key === '7d' || key === '30d' || key === '90d'
      ? 'previous period'
      : key === 'month'
        ? 'same days before'
        : 'month before';

  return (
    <>
      <PageHeader
        title="Sales reports"
        subtitle={
          <>
            {rangeLabel(range.from, range.to)} · by delivery day · delivered orders only, incl. delivery fees
            {report.isFetching && <span className="ml-2 text-faint">Updating…</span>}
          </>
        }
        actions={
          <>
            <FilterSelect
              label="Period"
              tint={false}
              value={key}
              onChange={(k) => {
                if (k === 'custom') setCustom(range);
                setKey(k);
              }}
              options={RANGE_OPTIONS}
            />
            {key === 'custom' && (
              <>
                <Input
                  type="date"
                  pill
                  aria-label="From"
                  className="!h-8 !w-[136px] !px-3 !text-[13px]"
                  value={custom.from}
                  max={today}
                  onChange={(e) => e.target.value && setCustom({ ...custom, from: e.target.value })}
                />
                <span className="text-[13px] text-muted">to</span>
                <Input
                  type="date"
                  pill
                  aria-label="To"
                  className="!h-8 !w-[136px] !px-3 !text-[13px]"
                  value={custom.to}
                  onChange={(e) => e.target.value && setCustom({ ...custom, to: e.target.value })}
                />
              </>
            )}
            <Button variant="secondary" size="sm" disabled={!r} onClick={() => r && download(r)}>
              <IconDownload width={14} height={14} /> Export CSV
            </Button>
          </>
        }
      />

      {!valid && <ErrorNote error={new Error('The start date must be on or before the end date.')} />}
      <ErrorNote error={report.error} />

      {!r ? (
        <div className="flex flex-col gap-4">
          <Skeleton className="h-28" />
          <Skeleton className="h-80" />
        </div>
      ) : (
        <div
          className={`flex flex-col gap-5 transition-opacity ${report.isPlaceholderData ? 'opacity-60' : ''}`}
        >
          <StatStrip
            stats={[
              {
                icon: <IconCash width={18} height={18} />,
                tone: 'green',
                label: 'Sales',
                value: formatAmount(r.totals.revenuePkr),
                sub: <Delta now={r.totals.revenuePkr} before={r.previous.revenuePkr} label={vs} />,
              },
              {
                icon: <IconOrders width={18} height={18} />,
                tone: 'sky',
                label: 'Orders delivered',
                value: r.totals.orders,
                sub: <Delta now={r.totals.orders} before={r.previous.orders} label={vs} />,
              },
              {
                icon: <IconTag width={18} height={18} />,
                tone: 'amber',
                label: 'Average order',
                value: formatAmount(r.totals.avgOrderPkr),
                sub: <Delta now={r.totals.avgOrderPkr} before={r.previous.avgOrderPkr} label={vs} />,
              },
              {
                icon: <IconBox width={18} height={18} />,
                tone: 'clay',
                label: 'Items sold',
                value: r.totals.itemsSold,
                sub: `Delivery fees ${formatAmount(r.totals.deliveryFeesPkr)}`,
              },
              {
                icon: <IconUsers width={18} height={18} />,
                tone: 'plum',
                label: 'Customers',
                value: r.totals.customers,
                sub: `${r.totals.newCustomers} ordered for the first time`,
              },
            ]}
          />

          <RevenueChart daily={r.daily} />

          <div className="grid gap-5 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
            <TopProducts rows={r.products} revenue={r.products.reduce((s, p) => s + p.revenuePkr, 0)} />
            <div className="flex flex-col gap-5">
              <Areas rows={r.areas} />
              <Outcomes rows={r.statuses} />
            </div>
          </div>

          <RiderCash rows={r.riders} />
        </div>
      )}
    </>
  );
}
