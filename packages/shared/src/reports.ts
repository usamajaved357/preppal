import { z } from 'zod';
import type { Pkr } from './money';
import type { OrderStatus } from './order-status';
import { addDays } from './time';

/**
 * Sales reports (Admin → Reports). Ranges are by delivery date, inclusive, in the business timezone.
 * "Sales" counts delivered orders only; cancelled and failed orders are reported separately.
 */
export const MAX_REPORT_DAYS = 366;

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD');
export const reportQuerySchema = z
  .object({ from: isoDate, to: isoDate })
  .refine((q) => q.from <= q.to, { message: '`from` must be on or before `to`', path: ['from'] })
  .refine((q) => daysInRange(q.from, q.to) <= MAX_REPORT_DAYS, {
    message: `Pick at most ${MAX_REPORT_DAYS} days`,
    path: ['to'],
  });
export type ReportQuery = z.infer<typeof reportQuerySchema>;

export interface SalesTotals {
  /** Delivered orders' totals, delivery fees included. */
  revenuePkr: Pkr;
  orders: number;
  avgOrderPkr: Pkr;
  itemsSold: number;
  deliveryFeesPkr: Pkr;
  cancelled: number;
  failed: number;
  /** Distinct customers with a delivered order. */
  customers: number;
  /** Of `customers`, those whose first-ever (non-cancelled) order falls in the range. */
  newCustomers: number;
}

export interface SalesReportDto {
  from: string;
  to: string;
  /** The same number of days immediately before `from`, for comparison. */
  prevFrom: string;
  prevTo: string;
  totals: SalesTotals;
  previous: SalesTotals;
  /** One row per day in the range (zero-filled). */
  daily: { date: string; revenuePkr: Pkr; orders: number }[];
  /** Top products by delivered revenue. */
  products: { productId: string; name: string; qty: number; revenuePkr: Pkr }[];
  areas: { areaName: string; orders: number; revenuePkr: Pkr }[];
  /** Cash-on-delivery per rider for delivered orders. `riderId` null = no rider assigned. */
  riders: { riderId: string | null; name: string; delivered: number; cashPkr: Pkr; collectedPkr: Pkr }[];
  /** Every order in the range by status (all statuses). */
  statuses: { status: OrderStatus; count: number }[];
}

/** Inclusive day count between two YYYY-MM-DD dates. */
export function daysInRange(from: string, to: string): number {
  const ms = Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`);
  return Math.round(ms / 86_400_000) + 1;
}

/** The equally long period that ends the day before `from`. */
export function previousRange(from: string, to: string): { from: string; to: string } {
  const n = daysInRange(from, to);
  return { from: addDays(from, -n), to: addDays(from, -1) };
}

/** Adds zero rows for days without sales so charts show gaps honestly. */
export function fillDaily(
  from: string,
  to: string,
  rows: { date: string; revenuePkr: number; orders: number }[],
): SalesReportDto['daily'] {
  const byDate = new Map(rows.map((r) => [r.date, r]));
  return Array.from({ length: daysInRange(from, to) }, (_, i) => {
    const date = addDays(from, i);
    const r = byDate.get(date);
    return { date, revenuePkr: r?.revenuePkr ?? 0, orders: r?.orders ?? 0 };
  });
}

/** Percentage change; null when there is no base to compare with. */
export function pctChange(now: number, before: number): number | null {
  if (before === 0) return now === 0 ? 0 : null;
  return Math.round(((now - before) / before) * 1000) / 10;
}
