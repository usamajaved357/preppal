import { orderItems, orders, riders } from '@preppal/db';
import {
  fillDaily,
  ORDER_STATUSES,
  type OrderStatus,
  previousRange,
  type SalesReportDto,
  type SalesTotals,
} from '@preppal/shared';
import { and, between, desc, eq, ne, sql } from 'drizzle-orm';
import type { Variables } from '../env';

type Db = Variables['db'];

/** SUM() is NULL over zero rows; every aggregate goes through this. */
const n = (v: number | string | null | undefined) => Number(v ?? 0);
const delivered = sql`${orders.status} = 'delivered'`;

async function totals(db: Db, from: string, to: string): Promise<SalesTotals> {
  const inRange = between(orders.deliveryDate, from, to);
  const firsts = db
    .select({ customerId: orders.customerId, first: sql<string>`min(${orders.deliveryDate})`.as('first') })
    .from(orders)
    .where(ne(orders.status, 'cancelled'))
    .groupBy(orders.customerId)
    .as('firsts');
  const [[t], [items], [fresh]] = await Promise.all([
    db
      .select({
        revenue: sql<number>`sum(case when ${delivered} then ${orders.totalPkr} else 0 end)`,
        orders: sql<number>`sum(case when ${delivered} then 1 else 0 end)`,
        fees: sql<number>`sum(case when ${delivered} then ${orders.deliveryFeePkr} else 0 end)`,
        cancelled: sql<number>`sum(case when ${orders.status} = 'cancelled' then 1 else 0 end)`,
        failed: sql<number>`sum(case when ${orders.status} = 'failed_delivery' then 1 else 0 end)`,
        customers: sql<number>`count(distinct case when ${delivered} then ${orders.customerId} end)`,
      })
      .from(orders)
      .where(inRange),
    db
      .select({ qty: sql<number>`sum(${orderItems.qty})` })
      .from(orderItems)
      .innerJoin(orders, eq(orderItems.orderId, orders.id))
      .where(and(inRange, eq(orders.status, 'delivered'))),
    // Delivered customers in the range whose first-ever non-cancelled order is also in the range.
    db
      .select({ count: sql<number>`count(distinct ${orders.customerId})` })
      .from(orders)
      .innerJoin(firsts, eq(firsts.customerId, orders.customerId))
      .where(and(inRange, eq(orders.status, 'delivered'), sql`${firsts.first} >= ${from}`)),
  ]);
  const revenue = n(t?.revenue);
  const count = n(t?.orders);
  return {
    revenuePkr: revenue,
    orders: count,
    avgOrderPkr: count ? Math.round(revenue / count) : 0,
    itemsSold: n(items?.qty),
    deliveryFeesPkr: n(t?.fees),
    cancelled: n(t?.cancelled),
    failed: n(t?.failed),
    customers: n(t?.customers),
    newCustomers: n(fresh?.count),
  };
}

/** Everything the Reports page shows, in one round of parallel D1 queries. */
export async function salesReport(db: Db, from: string, to: string): Promise<SalesReportDto> {
  const prev = previousRange(from, to);
  const inRange = between(orders.deliveryDate, from, to);
  const deliveredInRange = and(inRange, eq(orders.status, 'delivered'));

  const [current, previous, daily, products, areas, riderRows, statuses] = await Promise.all([
    totals(db, from, to),
    totals(db, prev.from, prev.to),
    db
      .select({
        date: orders.deliveryDate,
        revenuePkr: sql<number>`sum(${orders.totalPkr})`,
        orders: sql<number>`count(*)`,
      })
      .from(orders)
      .where(deliveredInRange)
      .groupBy(orders.deliveryDate),
    db
      .select({
        productId: orderItems.productId,
        name: sql<string>`max(${orderItems.productName})`,
        qty: sql<number>`sum(${orderItems.qty})`,
        revenuePkr: sql<number>`sum(${orderItems.lineTotalPkr})`,
      })
      .from(orderItems)
      .innerJoin(orders, eq(orderItems.orderId, orders.id))
      .where(deliveredInRange)
      .groupBy(orderItems.productId)
      .orderBy(desc(sql`sum(${orderItems.lineTotalPkr})`))
      .limit(10),
    db
      .select({
        areaName: orders.areaName,
        orders: sql<number>`count(*)`,
        revenuePkr: sql<number>`sum(${orders.totalPkr})`,
      })
      .from(orders)
      .where(deliveredInRange)
      .groupBy(orders.areaName)
      .orderBy(desc(sql`sum(${orders.totalPkr})`)),
    db
      .select({
        riderId: orders.riderId,
        name: sql<string | null>`max(${riders.name})`,
        delivered: sql<number>`count(*)`,
        cashPkr: sql<number>`sum(${orders.totalPkr})`,
        collectedPkr: sql<number>`sum(case when ${orders.codCollected} then ${orders.totalPkr} else 0 end)`,
      })
      .from(orders)
      .leftJoin(riders, eq(orders.riderId, riders.id))
      .where(deliveredInRange)
      .groupBy(orders.riderId)
      .orderBy(desc(sql`sum(${orders.totalPkr})`)),
    db
      .select({ status: orders.status, count: sql<number>`count(*)` })
      .from(orders)
      .where(inRange)
      .groupBy(orders.status),
  ]);

  const statusCount = new Map(statuses.map((s) => [s.status, n(s.count)]));
  return {
    from,
    to,
    prevFrom: prev.from,
    prevTo: prev.to,
    totals: current,
    previous,
    daily: fillDaily(
      from,
      to,
      daily.map((d) => ({ date: d.date, revenuePkr: n(d.revenuePkr), orders: n(d.orders) })),
    ),
    products: products.map((p) => ({ ...p, qty: n(p.qty), revenuePkr: n(p.revenuePkr) })),
    areas: areas.map((a) => ({ ...a, orders: n(a.orders), revenuePkr: n(a.revenuePkr) })),
    riders: riderRows.map((r) => ({
      riderId: r.riderId,
      name: r.name ?? 'No rider assigned',
      delivered: n(r.delivered),
      cashPkr: n(r.cashPkr),
      collectedPkr: n(r.collectedPkr),
    })),
    statuses: ORDER_STATUSES.map((status: OrderStatus) => ({ status, count: statusCount.get(status) ?? 0 })),
  };
}
