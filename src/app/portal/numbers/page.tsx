import Link from "next/link";
import { requirePortalAccount } from "@/server/auth";
import { numbersFor } from "@/server/numbers";
import { Card, Empty, kesAmount } from "@/components/portal/ui";
import { MonthChart, type ChartMonth } from "@/components/portal/MonthChart";
import { ButtonLink } from "@/components/ui/Button";
import { ChevronLeft } from "@/components/ui/icons";

export const metadata = { title: "Your numbers" };

const monthName = (key: string, style: "short" | "long") =>
  new Date(`${key}-15T12:00:00Z`).toLocaleDateString("en-KE", style === "short" ? { month: "short" } : { month: "long", year: "numeric" });

/** "KES 1,200 more than November", in words, with no colour carrying the meaning. */
function versus(now: number, then: number, last: string, money: boolean) {
  const diff = now - then;
  const amount = money ? kesAmount(Math.abs(diff)) : String(Math.abs(diff));
  if (diff === 0) return `Same as ${last}`;
  return `${diff > 0 ? "↑" : "↓"} ${amount} ${diff > 0 ? "more" : "less"} than ${last}`;
}

export default async function NumbersPage() {
  const a = await requirePortalAccount();
  const n = await numbersFor(a.workspace.id);
  const lastName = n.months.length > 1 ? monthName(n.months[n.months.length - 2].month, "long").split(" ")[0] : "last month";
  const nothingYet = n.months.every((m) => m.orders === 0 && m.paid === 0) && n.enquiries.total === 0 && n.customers.total === 0;

  const back = (
    <Link href="/portal" className="-my-3 inline-flex min-h-11 w-fit items-center gap-1 text-[0.88rem] font-semibold text-ink-soft hover:text-ink">
      <ChevronLeft className="h-3.5 w-3.5" /> Today
    </Link>
  );

  if (nothingYet) {
    return (
      <div className="grid max-w-3xl gap-6">
        {back}
        <h1 className="font-display text-[1.75rem] leading-tight text-ink sm:text-[2rem]">Your numbers</h1>
        <Empty title="Your numbers start with your first order" action={<ButtonLink href="/portal/orders/new">Record an order</ButtonLink>}>
          As you record orders and enquiries come in, you&apos;ll see what you&apos;re paid each month, your best-selling products
          and how many customers come back.
        </Empty>
      </div>
    );
  }

  const months: ChartMonth[] = n.months.map((m) => ({ key: m.month, short: monthName(m.month, "short"), long: monthName(m.month, "long"), paid: m.paid, orders: m.orders }));
  const t = n.thisMonth;
  const l = n.lastMonth;
  const repeatShare = n.customers.total > 0 ? Math.round((n.customers.repeat / n.customers.total) * 100) : 0;
  const convertShare = n.enquiries.total > 0 ? Math.round((n.enquiries.converted / n.enquiries.total) * 100) : 0;
  const topMax = Math.max(1, ...n.topProducts.map((p) => p.value));

  return (
    <div className="grid max-w-3xl gap-8">
      <div className="grid gap-2">
        {back}
        <h1 className="font-display text-[1.75rem] leading-tight text-ink sm:text-[2rem]">Your numbers</h1>
        <p className="text-[0.95rem] text-ink-soft">From the orders, customers and enquiries in your workspace.</p>
      </div>

      <section>
        <h2 className="mb-3 font-display text-[1.15rem] text-ink">This month</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Tile label="Paid to you" value={kesAmount(t.paid)} note={versus(t.paid, l.paid, lastName, true)} />
          <Tile label="Orders" value={String(t.orders)} note={versus(t.orders, l.orders, lastName, false)} />
          <Tile label="New customers" value={String(t.customers)} note={versus(t.customers, l.customers, lastName, false)} />
          <Tile label="Enquiries" value={String(t.enquiries)} note={versus(t.enquiries, l.enquiries, lastName, false)} />
        </div>
      </section>

      <section>
        <h2 className="mb-3 font-display text-[1.15rem] text-ink">The last six months</h2>
        <Card className="p-5 sm:p-6">
          <MonthChart months={months} />
        </Card>
      </section>

      <section className="grid gap-2 sm:grid-cols-3">
        <Tile label="Owed to you" value={kesAmount(n.owed)} href={n.owed > 0 ? "/portal/orders?status=unpaid" : undefined} note={n.owed > 0 ? "See who hasn't paid" : "Everyone has paid"} />
        <Tile
          label="Average order"
          value={n.averageOrder ? kesAmount(n.averageOrder) : "None yet"}
          note="Paid orders, last 90 days"
        />
        <Tile
          label="Customers who came back"
          value={n.customers.total > 0 ? `${repeatShare}%` : "None yet"}
          note={`${n.customers.repeat} of ${n.customers.total} ordered more than once`}
        />
      </section>

      {n.enquiries.total > 0 && (
        <section>
          <h2 className="mb-3 font-display text-[1.15rem] text-ink">Enquiries from your page</h2>
          <Card className="p-5 sm:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="text-[0.95rem] text-ink-soft">Became customers</span>
              <span className="text-[1.05rem] font-semibold tabular-nums text-ink">
                {n.enquiries.converted} of {n.enquiries.total} <span className="font-medium text-ink-mute">· {convertShare}%</span>
              </span>
            </div>
            <div aria-hidden className="mt-3 h-2 overflow-hidden rounded-full bg-forest/[0.1]">
              <div className="h-full rounded-full bg-forest" style={{ width: `${Math.max(convertShare, n.enquiries.converted > 0 ? 3 : 0)}%` }} />
            </div>
            <p className="mt-3 text-[0.88rem] leading-relaxed text-ink-soft">
              An enquiry counts once you record an order for them or add them as a customer.
            </p>
          </Card>
        </section>
      )}

      {n.topProducts.length > 0 && (
        <section>
          <h2 className="mb-3 font-display text-[1.15rem] text-ink">Best sellers, last 90 days</h2>
          <Card className="divide-y divide-ink/[0.07]">
            {n.topProducts.map((p) => (
              <div key={p.name} className="px-4 py-3 sm:px-5">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0 text-[0.95rem] font-medium text-ink">{p.name}</span>
                  <span className="shrink-0 text-[0.9rem] font-semibold tabular-nums text-ink">{kesAmount(p.value)}</span>
                </div>
                <div className="mt-2 flex items-center gap-3">
                  <div aria-hidden className="h-1.5 flex-1 overflow-hidden rounded-full bg-forest/[0.08]">
                    <div className="h-full rounded-full bg-forest/80" style={{ width: `${(p.value / topMax) * 100}%` }} />
                  </div>
                  <span className="shrink-0 text-[0.8rem] tabular-nums text-ink-mute">{p.qty} sold</span>
                </div>
              </div>
            ))}
          </Card>
        </section>
      )}
    </div>
  );
}

function Tile({ label, value, note, href }: { label: string; value: string; note?: string; href?: string }) {
  const body = (
    <>
      <div className="text-[0.78rem] font-medium leading-snug text-ink-mute">{label}</div>
      <div className="mt-1 text-[1.2rem] font-semibold leading-tight tracking-[-0.01em] text-ink tabular-nums [overflow-wrap:anywhere] sm:text-[1.3rem]">{value}</div>
      {note && <div className="mt-1 text-[0.78rem] leading-snug text-ink-soft">{note}</div>}
    </>
  );
  const cls = "flex min-w-0 flex-col rounded-2xl border border-ink/[0.08] bg-paper px-3.5 py-3 shadow-[0_1px_2px_rgb(22_36_28/0.04)]";
  return href ? (
    <Link href={href} className={cls + " transition-colors hover:border-ink/20"}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}
