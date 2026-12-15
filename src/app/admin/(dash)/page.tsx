import Link from "next/link";
import { Section, Stat, relativeDay } from "@/components/admin/bits";
import { Card, Empty, kesAmount } from "@/components/portal/ui";
import { PLAN } from "@/config/plans";
import { STAGES, overview, todos, type Todo } from "@/server/admin/data";

export const metadata = { title: "Overview" };

const KIND: Record<Todo["kind"], { label: string; tone: string }> = {
  failed_payment: { label: "Payment failed", tone: "bg-clay-soft text-clay" },
  renewal: { label: "Renewal", tone: "bg-clay-soft text-clay" },
  deliverable: { label: "Setup", tone: "bg-[#f3e3c3] text-[#7a5412]" },
  follow_up: { label: "Follow up", tone: "bg-sage-soft text-forest" },
  unpaid_signup: { label: "Not paid", tone: "bg-ink/[0.06] text-ink-soft" },
  lead: { label: "Lead", tone: "bg-sage-soft text-forest" },
};

export default async function AdminOverview() {
  const [o, list] = await Promise.all([overview(), todos()]);
  const change = o.revenueLastMonth ? Math.round(((o.revenueMonth - o.revenueLastMonth) / o.revenueLastMonth) * 100) : null;
  const month = new Date().toLocaleDateString("en-KE", { month: "long", timeZone: "Africa/Nairobi" });
  const total = Object.values(o.stages).reduce((a, b) => a + b, 0);

  return (
    <div className="grid grid-cols-1 gap-10">
      <div>
        <div className="text-[0.85rem] font-semibold text-clay">
          {new Date().toLocaleDateString("en-KE", { weekday: "long", day: "numeric", month: "long", timeZone: "Africa/Nairobi" })}
        </div>
        <h1 className="mt-1 font-display text-[2.2rem] leading-[1.05] tracking-[-0.02em] text-ink sm:text-[2.6rem]">Suppli Afya today</h1>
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
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[0.72rem] font-semibold ${KIND[t.kind].tone}`}>{KIND[t.kind].label}</span>
                <span className="min-w-0 flex-1">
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
        <Stat label="Price" value={kesAmount(PLAN.setupFee)} sub={`setup, then ${kesAmount(PLAN.monthly)} a month`} />
      </div>
    </div>
  );
}
