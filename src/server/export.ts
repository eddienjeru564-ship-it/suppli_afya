import { db } from "./db";

/** One spreadsheet cell. Quoted, and a leading = + - @ made plain text so a spreadsheet never runs it. */
export function csvCell(v: string | number | null | undefined): string {
  let s = v === null || v === undefined ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) || s !== s.trim() ? `"${s.replace(/"/g, '""')}"` : s;
}

const day = (d: Date | null) => (d ? new Date(d).toISOString().slice(0, 10) : "");
/** 0712 345 678: the spaces keep Excel from dropping the leading 0. */
const localPhone = (p: string | null) => {
  if (!p) return "";
  const l = p.startsWith("254") ? `0${p.slice(3)}` : p;
  return /^0\d{9}$/.test(l) ? `${l.slice(0, 4)} ${l.slice(4, 7)} ${l.slice(7)}` : l;
};

/** The distributor's own customers as a CSV file: who they are and what they've bought. */
export async function customersCsv(workspaceId: string): Promise<string> {
  const d = await db();
  const rows = await d.query<{
    name: string;
    phone: string | null;
    created_at: Date;
    orders: number;
    paid: number;
    last_order_at: Date | null;
    next_reorder_at: Date | null;
    notes: string | null;
  }>(
    `select c.name, c.phone, c.created_at, c.notes,
            count(o.id) filter (where o.status <> 'cancelled')::int as orders,
            coalesce(sum(o.total) filter (where o.paid_at is not null and o.status <> 'cancelled'), 0)::int as paid,
            max(o.created_at) filter (where o.status <> 'cancelled') as last_order_at,
            (select o2.reorder_due_at from orders o2 where o2.customer_id = c.id and o2.status in ('paid', 'delivered')
              order by o2.created_at desc limit 1) as next_reorder_at
       from customers c left join orders o on o.customer_id = c.id
      where c.workspace_id = $1
      group by c.id order by c.name`,
    [workspaceId],
  );
  const head = ["Name", "Phone", "Customer since", "Orders", "Paid in total (KES)", "Last order", "Likely to need more", "Notes"];
  const lines = rows.map((r) =>
    [r.name, localPhone(r.phone), day(r.created_at), r.orders, r.paid, day(r.last_order_at), day(r.next_reorder_at), r.notes]
      .map(csvCell)
      .join(","),
  );
  // The BOM makes Excel read the names as UTF-8.
  return "\uFEFF" + [head.join(","), ...lines].join("\r\n") + "\r\n";
}
