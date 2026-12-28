import Link from "next/link";
import { requirePortalAccount } from "@/server/auth";
import { db } from "@/server/db";
import { prospect as getProspect } from "@/server/portal";
import { PageHeader } from "@/components/portal/ui";
import { ChevronLeft } from "@/components/ui/icons";
import { PRODUCTS_BY_ID } from "@/engine";
import { OrderForm } from "./OrderForm";

export const metadata = { title: "New order" };

export default async function NewOrderPage(props: PageProps<"/portal/orders/new">) {
  const sp = await props.searchParams;
  const a = await requirePortalAccount();
  const d = await db();
  const uuid = (v: unknown) => (typeof v === "string" && /^[0-9a-f-]{36}$/.test(v) ? v : undefined);
  const prospectId = uuid(sp.prospect);
  const customerId = uuid(sp.customer);
  const againId = uuid(sp.again);

  const [customers, priceRows, p] = await Promise.all([
    d.query<{ id: string; name: string; phone: string | null }>(`select id, name, phone from customers where workspace_id = $1 order by name`, [
      a.workspace.id,
    ]),
    d.query<{ customer_id: string; items: { productId: string; unitPrice: number }[] }>(
      `select customer_id, items from orders where workspace_id = $1 order by created_at desc limit 200`,
      [a.workspace.id],
    ),
    prospectId ? getProspect(a.workspace.id, prospectId) : Promise.resolve(null),
  ]);
  // "Order again": the same customer and products as that order, at the prices used then.
  const [again] = againId
    ? await d.query<{ customer_id: string; items: { productId: string; qty: number; unitPrice: number }[] }>(
        `select customer_id, items from orders where workspace_id = $1 and id = $2`,
        [a.workspace.id, againId],
      )
    : [];
  const preset = again?.items
    .filter((i) => PRODUCTS_BY_ID[i.productId])
    .map((i) => ({ productId: i.productId, qty: Math.max(1, i.qty), unitPrice: i.unitPrice > 0 ? String(i.unitPrice) : "" }));

  // Remember the last price used for each product, so repeat orders are one tap.
  const lastPrices: Record<string, number> = {};
  for (const r of priceRows) for (const i of r.items) if (!(i.productId in lastPrices) && i.unitPrice > 0) lastPrices[i.productId] = i.unitPrice;

  const recentIds = [...new Set(priceRows.map((r) => r.customer_id))].slice(0, 3);

  const usableProspect = p && !p.customer_id ? { id: p.id, name: p.name } : undefined;
  const suggested = p ? p.products : [];

  return (
    <div className="max-w-2xl">
      <Link href="/portal/orders" className="-mt-3 mb-1 inline-flex min-h-11 items-center gap-1 text-[0.88rem] font-semibold text-ink-soft hover:text-ink">
        <ChevronLeft className="h-3.5 w-3.5" /> Orders
      </Link>
      <PageHeader
        title="New order"
        sub={
          preset?.length
            ? "Their last order is filled in. Change anything that's different this time."
            : p
              ? "We've filled in their suggested plan. Change it to what they actually ordered."
              : undefined
        }
      />
      <OrderForm
        customers={customers}
        presetCustomerId={again?.customer_id ?? customerId ?? p?.customer_id ?? undefined}
        preset={preset?.length ? preset : undefined}
        prospect={usableProspect}
        suggested={suggested}
        lastPrices={lastPrices}
        recentIds={recentIds}
      />
    </div>
  );
}
