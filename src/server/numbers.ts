import { db } from "./db";

/**
 * The distributor's numbers page: only what the workspace already records (orders, customers,
 * enquiries). Months are Nairobi months. Cancelled orders never count.
 */

export interface MonthPoint {
  month: string; // YYYY-MM
  paid: number;
  orders: number;
}

export interface Numbers {
  months: MonthPoint[];
  thisMonth: { paid: number; orders: number; customers: number; enquiries: number };
  lastMonth: { paid: number; orders: number; customers: number; enquiries: number };
  owed: number;
  averageOrder: number | null;
  customers: { total: number; repeat: number };
  enquiries: { total: number; converted: number };
  topProducts: { name: string; qty: number; value: number }[];
}

const TZ = "Africa/Nairobi";

export async function numbersFor(wsId: string): Promise<Numbers> {
  const d = await db();
  const local = `(now() at time zone '${TZ}')`;
  const [months, periods, totals, top] = await Promise.all([
    d.query<{ month: string; paid: number; orders: number }>(
      `with m as (
         select to_char(generate_series(date_trunc('month', ${local}) - interval '5 months', date_trunc('month', ${local}), interval '1 month'), 'YYYY-MM') as month
       )
       select m.month,
         coalesce((select sum(total) from orders where workspace_id = $1 and paid_at is not null
                    and to_char(paid_at at time zone '${TZ}', 'YYYY-MM') = m.month), 0)::int as paid,
         (select count(*) from orders where workspace_id = $1 and status <> 'cancelled'
                    and to_char(created_at at time zone '${TZ}', 'YYYY-MM') = m.month)::int as orders
       from m order by m.month`,
      [wsId],
    ),
    d.query<{ which: "this" | "last"; paid: number; orders: number; customers: number; enquiries: number }>(
      `with p as (
         select 'this' as which, date_trunc('month', ${local}) as start, date_trunc('month', ${local}) + interval '1 month' as stop
         union all
         select 'last', date_trunc('month', ${local}) - interval '1 month', date_trunc('month', ${local})
       )
       select p.which,
         coalesce((select sum(total) from orders where workspace_id = $1 and paid_at is not null
                    and paid_at at time zone '${TZ}' >= p.start and paid_at at time zone '${TZ}' < p.stop), 0)::int as paid,
         (select count(*) from orders where workspace_id = $1 and status <> 'cancelled'
                    and created_at at time zone '${TZ}' >= p.start and created_at at time zone '${TZ}' < p.stop)::int as orders,
         (select count(*) from customers where workspace_id = $1
                    and created_at at time zone '${TZ}' >= p.start and created_at at time zone '${TZ}' < p.stop)::int as customers,
         (select count(*) from prospects where workspace_id = $1
                    and created_at at time zone '${TZ}' >= p.start and created_at at time zone '${TZ}' < p.stop)::int as enquiries
       from p`,
      [wsId],
    ),
    d.query<{ owed: number; avg: number | null; customers: number; repeat: number; enquiries: number; converted: number }>(
      `select
         (select coalesce(sum(total), 0) from orders where workspace_id = $1 and status = 'unpaid')::int as owed,
         (select round(avg(total)) from orders where workspace_id = $1 and paid_at is not null and paid_at > now() - interval '90 days')::int as avg,
         (select count(*) from customers where workspace_id = $1)::int as customers,
         (select count(*) from (select customer_id from orders where workspace_id = $1 and status <> 'cancelled'
                                 group by customer_id having count(*) > 1) r)::int as repeat,
         (select count(*) from prospects where workspace_id = $1)::int as enquiries,
         (select count(*) from prospects where workspace_id = $1 and (status = 'converted' or customer_id is not null))::int as converted`,
      [wsId],
    ),
    d.query<{ name: string; qty: number; value: number }>(
      `select i->>'name' as name,
              sum((i->>'qty')::int)::int as qty,
              sum((i->>'qty')::int * (i->>'unitPrice')::int)::int as value
         from orders o, jsonb_array_elements(o.items) i
        where o.workspace_id = $1 and o.status <> 'cancelled' and o.created_at > now() - interval '90 days'
        group by 1 order by value desc, qty desc limit 5`,
      [wsId],
    ),
  ]);
  const period = (w: "this" | "last") => {
    const r = periods.find((p) => p.which === w);
    return { paid: r?.paid ?? 0, orders: r?.orders ?? 0, customers: r?.customers ?? 0, enquiries: r?.enquiries ?? 0 };
  };
  const t = totals[0];
  return {
    months,
    thisMonth: period("this"),
    lastMonth: period("last"),
    owed: t.owed,
    averageOrder: t.avg,
    customers: { total: t.customers, repeat: t.repeat },
    enquiries: { total: t.enquiries, converted: t.converted },
    topProducts: top,
  };
}
