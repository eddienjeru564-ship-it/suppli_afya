import Link from "next/link";
import { requireAdmin } from "@/server/admin/auth";
import { Section, Stat, relativeDay } from "@/components/admin/bits";
import { Card, Empty, kesAmount } from "@/components/portal/ui";
import { FOUNDING, PLAN } from "@/config/plans";
import { foundingSpotsLeft } from "@/server/payments";
import { STAGES, overview, todos, type Todo } from "@/server/admin/data";

/** A stuck query fails fast instead of holding the request for minutes. */
export const maxDuration = 30;
export const metadata = { title: "Overview" };

const KIND: Record<Todo["kind"], { label: string; tone: string }> = {
  failed_payment: { label: "Payment failed", tone: "bg-[#c2542d]" },
  renewal: { label: "Renewal", tone: "bg-[#c2542d]" },
  deliverable: { label: "Setup", tone: "bg-[#c48b2c]" },
  follow_up: { label: "Follow up", tone: "bg-[#2f7d4f]" },
  unpaid_signup: { label: "Not paid", tone: "bg-[#b5b8b2]" },
  lead: { label: "Lead", tone: "bg-[#5b7fa6]" },
};

export default async function AdminOverview() {
  // Layouts and pages render in parallel: each page checks the session before it reads anything.
  await requireAdmin();
  const [o, list, spotsLeft] = await Promise.all([overview(), todos(), foundingSpotsLeft()]);
  const change = o.revenueLastMonth ? Math.round(((o.revenueMonth - o.revenueLastMonth) / o.revenueLastMonth) * 100) : null;
  const month = new Date().toLocaleDateString("en-KE", { month: "long", timeZone: "Africa/Nairobi" });
  const total = Object.values(o.stages).reduce((a, b) => a + b, 0);

  return (
    <div className="grid grid-cols-1 gap-10">
      <div>
        <div className="text-[0.82rem] font-medium text-ink-mute">
          {new Date().toLocaleDateString("en-KE", { weekday: "long", day: "numeric", month: "long", timeZone: "Africa/Nairobi" })}
        </div>
        <h1 className="mt-1 font-display text-[1.9rem] leading-tight text-ink sm:text-[2.2rem]">Suppli Afya today</h1>
        <p className="mt-2 text-ink-soft">
          {list.length ? `${list.length} ${list.length === 1 ? "thing needs" : "things need"} a person today, most urgent first.` : "Nothing needs a person right now."}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <Stat label="Monthly recurring" value={kesAmount(o.mrr)} sub={`${o.stages.live + o.stages.setting_up + o.stages.renewing} paying distributors`} href="/admin/distributors" />
        <Stat
          label={`Paid in ${month}`}
          value={kesAmount(o.revenueMonth)}
          sub={change === null ? "First month with payments" : `${change >= 0 ? "+" : ""}${change}% on last month`}
          href="/admin/payments"
        />
        <Stat label="All-time revenue" value={kesAmount(o.revenueAll)} href="/admin/payments?status=succeeded" />
        <Stat
          label="Setup work open"
          value={String(o.openDeliverables)}
          sub={o.overdueDeliverables ? `${o.overdueDeliverables} overdue` : "None overdue"}
          href="/admin/deliverables"
          alert={o.overdueDeliverables > 0}
        />
      </div>

      <Section title="Needs you today">
        {list.length === 0 ? (
          <Empty title="All clear">Failed payments, renewals, overdue setup work, follow-ups and new leads appear here.</Empty>
        ) : (
          <Card className="divide-y divide-ink/10 overflow-hidden">
            {list.map((t, i) => (
              <Link key={i} href={t.href} className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-cream/60 sm:px-5">
                <span className="hidden w-[7.5rem] shrink-0 items-center gap-1.5 text-[0.78rem] font-medium text-ink-soft sm:inline-flex">
                  <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${KIND[t.kind].tone}`} />
                  {KIND[t.kind].label}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="mb-0.5 flex items-center gap-1.5 text-[0.74rem] font-medium text-ink-mute sm:hidden">
                    <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${KIND[t.kind].tone}`} />
                    {KIND[t.kind].label}
                    {t.when ? ` · ${relativeDay(t.when)}` : ""}
                  </span>
                  <span className="block truncate font-semibold text-ink">{t.title}</span>
                  <span className="block text-[0.86rem] leading-snug text-ink-soft">{t.detail}</span>
                </span>
                {t.when && <span className="hidden shrink-0 text-[0.8rem] text-ink-mute sm:block">{relativeDay(t.when)}</span>}
              </Link>
            ))}
          </Card>
        )}
      </Section>

      <Section title="Distributors by stage" action={<span className="text-[0.85rem] text-ink-mute">{total} in all</span>}>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {STAGES.map((s) => (
            <Stat key={s.id} label={s.label} value={String(o.stages[s.id])} sub={s.hint} href={`/admin/distributors?stage=${s.id}`} alert={s.id === "lapsed" && o.stages.lapsed > 0} />
          ))}
        </div>
      </Section>

      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <Stat label={`Sign-ups in ${month}`} value={String(o.signupsMonth)} href="/admin/distributors" />
        <Stat label="Open leads" value={String(o.leadsOpen)} href="/admin/leads" />
        <Stat label="Failed payments, 7 days" value={String(o.paymentsFailedWeek)} href="/admin/payments?status=failed" alert={o.paymentsFailedWeek > 0} />
        {FOUNDING.open ? (
          <Stat
            label="Founding spots left"
            value={`${spotsLeft} of ${FOUNDING.spots}`}
            sub={spotsLeft === 0 ? "All taken: set FOUNDING.open to false in config/plans.ts" : `at ${kesAmount(FOUNDING.setupFee)} setup`}
            alert={spotsLeft === 0}
          />
        ) : (
          <Stat label="Price" value={kesAmount(PLAN.setupFee)} sub={`setup, then ${kesAmount(PLAN.monthly)} a month`} />
        )}
      </div>
    </div>
  );
}
