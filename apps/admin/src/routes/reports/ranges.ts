import { addDays, daysInRange, type SalesReportDto } from '@preppal/shared';

export type RangeKey = '7d' | '30d' | '90d' | 'month' | 'lastMonth' | 'custom';

export const RANGE_OPTIONS: { value: RangeKey; label: string }[] = [
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
  { value: '90d', label: '90 days' },
  { value: 'month', label: 'This month' },
  { value: 'lastMonth', label: 'Last month' },
  { value: 'custom', label: 'Custom' },
];

/** Preset ranges by delivery date, ending today (business timezone). */
export function presetRange(key: Exclude<RangeKey, 'custom'>, today: string): { from: string; to: string } {
  const monthStart = `${today.slice(0, 7)}-01`;
  switch (key) {
    case '7d':
      return { from: addDays(today, -6), to: today };
    case '30d':
      return { from: addDays(today, -29), to: today };
    case '90d':
      return { from: addDays(today, -89), to: today };
    case 'month':
      return { from: monthStart, to: today };
    case 'lastMonth': {
      const end = addDays(monthStart, -1);
      return { from: `${end.slice(0, 7)}-01`, to: end };
    }
  }
}

const fmt = (iso: string, o: Intl.DateTimeFormatOptions) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { timeZone: 'UTC', ...o });
export const shortDate = (iso: string) => fmt(iso, { day: 'numeric', month: 'short' });
export const longDate = (iso: string) => fmt(iso, { weekday: 'short', day: 'numeric', month: 'short' });
export const rangeLabel = (from: string, to: string) =>
  from === to
    ? longDate(from)
    : `${shortDate(from)} – ${fmt(to, { day: 'numeric', month: 'short', year: 'numeric' })}`;

export interface Bucket {
  key: string;
  label: string;
  revenuePkr: number;
  orders: number;
}

/** One bar per day while that fits (`maxBars`), otherwise one per week so bars stay readable. */
export function toBuckets(daily: SalesReportDto['daily'], maxBars = 92): Bucket[] {
  if (daily.length <= maxBars)
    return daily.map((d) => ({
      key: d.date,
      label: longDate(d.date),
      revenuePkr: d.revenuePkr,
      orders: d.orders,
    }));
  const out: Bucket[] = [];
  for (let i = 0; i < daily.length; i += 7) {
    const week = daily.slice(i, i + 7);
    const first = week[0];
    const last = week[week.length - 1];
    if (!first || !last) continue;
    out.push({
      key: first.date,
      label: `${shortDate(first.date)} – ${shortDate(last.date)}`,
      revenuePkr: week.reduce((s, d) => s + d.revenuePkr, 0),
      orders: week.reduce((s, d) => s + d.orders, 0),
    });
  }
  return out;
}

/** Compact money for axis labels: Rs 950, Rs 12k, Rs 1.2M. */
export function compactPkr(v: number): string {
  if (v >= 1_000_000) return `Rs ${(v / 1_000_000).toFixed(v % 1_000_000 ? 1 : 0)}M`;
  if (v >= 1000) return `Rs ${Math.round(v / 100) / 10}k`.replace('.0k', 'k');
  return `Rs ${v}`;
}

/** Rounds an axis maximum up to 1, 2, 2.5 or 5 × 10ⁿ so gridlines land on round numbers. */
export function niceMax(v: number): number {
  if (v <= 0) return 1;
  const pow = 10 ** Math.floor(Math.log10(v));
  const step = [1, 2, 2.5, 5, 10].find((m) => m * pow >= v) ?? 10;
  return step * pow;
}

export const periodDays = (r: { from: string; to: string }) => daysInRange(r.from, r.to);
