import Link from "next/link";
import { requireAdmin } from "@/server/admin/auth";
import { Stat, StatusPill, displayName } from "@/components/admin/bits";
import { adminInput } from "@/components/admin/StatefulForm";
import { buttonClass } from "@/components/ui/Button";
import { Card, Empty, PageHeader, Tabs, kesAmount } from "@/components/portal/ui";
import { MpesaCheck } from "@/components/admin/MpesaCheck";
import { paymentList } from "@/server/admin/data";
import { env, mpesaConfigured, paystackConfigured } from "@/server/env";

/** A stuck query fails fast instead of holding the request for minutes. */
export const maxDuration = 30;
export const metadata = { title: "Payments" };
const STATUSES = [
  { id: "", label: "All" },
  { id: "succeeded", label: "Paid" },
  { id: "pending", label: "Pending" },
  { id: "failed", label: "Failed" },
];
const day = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "");
const how = (m: string, provider: string) =>
  `${m === "mpesa" ? "M-Pesa" : m === "card" ? "Card" : m === "cash" ? "Cash" : m === "bank" ? "Bank" : m}${provider === "manual" ? " · by hand" : provider === "test" ? " · test" : ""}`;

export default async function Payments(props: PageProps<"/admin/payments">) {
  // Layouts and pages render in parallel: each page checks the session before it reads anything.
  await requireAdmin();
  const sp = await props.searchParams;
  const status = STATUSES.find((s) => s.id === sp.status)?.id ?? "";
  const from = day(sp.from);
  const to = day(sp.to);
  const list = await paymentList({ status: status || undefined, from: from || undefined, to: to || undefined });
  const paid = list.filter((p) => p.status === "succeeded");
  const qs = (s: string) => new URLSearchParams(Object.entries({ status: s, from, to }).filter(([, v]) => v)).toString();
  const exportHref = `/admin/payments/export${qs(status) ? `?${qs(status)}` : ""}`;

  return (
    <div>
      <PageHeader
        title="Payments"
        sub="Every payment, online or recorded by hand."
        action={
          <a href={exportHref} className={buttonClass("secondary", "md")}>
            Download CSV
          </a>
        }
      />
      <div className="mb-6 grid grid-cols-2 gap-2 lg:grid-cols-4">
        <Stat label="Paid in this view" value={kesAmount(paid.reduce((s, p) => s + p.amount, 0))} sub={`${paid.length} payments`} />
        <Stat label="By M-Pesa" value={kesAmount(paid.filter((p) => p.method === "mpesa").reduce((s, p) => s + p.amount, 0))} />
        <Stat label="By card" value={kesAmount(paid.filter((p) => p.method === "card").reduce((s, p) => s + p.amount, 0))} />
        <Stat label="Failed in this view" value={String(list.filter((p) => p.status === "failed").length)} alert={list.some((p) => p.status === "failed")} />
      </div>
      <Card className="mb-6 p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-[1.05rem] text-ink">Payment connections</h2>
          <span className="text-[0.85rem] text-ink-mute">
            Card: {paystackConfigured() ? "on (Paystack)" : "not set up"}
          </span>
        </div>
        <p className="mt-1 text-[0.92rem] text-ink-soft">
          {mpesaConfigured()
            ? `M-Pesa: on, straight from Safaricom Daraja (${env.daraja.environment}, ${env.daraja.transactionType === "till" ? `Till ${env.daraja.tillNumber || env.daraja.shortcode}` : `Paybill ${env.daraja.shortcode}`}).`
            : env.daraja.environment === "sandbox" && env.daraja.consumerKey
              ? "M-Pesa: sandbox keys are set, but the live site only takes production keys. Set MPESA_ENV=production once the Daraja app is live."
              : `M-Pesa: off. Add the MPESA_ keys from the Daraja portal in Vercel, then redeploy.${paystackConfigured() ? " Card payments work meanwhile." : " Card isn't set up either, so nobody can pay online yet: record payments by hand on each distributor's page."}`}
        </p>
        <div className="mt-4">
          <MpesaCheck ready={mpesaConfigured()} />
        </div>
      </Card>
      <form className="mb-4 flex flex-wrap items-end gap-2">
        {status && <input type="hidden" name="status" value={status} />}
        <label className="grid gap-1 text-[0.8rem] font-semibold text-ink-soft">
          From
          <input type="date" name="from" defaultValue={from} className={`${adminInput} w-auto`} />
        </label>
        <label className="grid gap-1 text-[0.8rem] font-semibold text-ink-soft">
          To
          <input type="date" name="to" defaultValue={to} className={`${adminInput} w-auto`} />
        </label>
        <button type="submit" className={buttonClass("secondary", "md")}>
          Show
        </button>
      </form>
      <Tabs current={`/admin/payments${qs(status) ? `?${qs(status)}` : ""}`} items={STATUSES.map((s) => ({ href: `/admin/payments${qs(s.id) ? `?${qs(s.id)}` : ""}`, label: s.label }))} />
      {list.length === 0 ? (
        <Empty title="No payments here">Payments appear as soon as someone pays on the site, or you record one on a distributor&apos;s page.</Empty>
      ) : (
        <Card className="divide-y divide-ink/10 overflow-hidden">
          {list.map((p) => (
            <Link key={p.id} href={`/admin/distributors/${p.workspace_id}#payments`} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 transition-colors hover:bg-cream/60 sm:px-5">
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold text-ink">{displayName(p)}</span>
                <span className="block text-[0.82rem] text-ink-mute">
                  {new Date(p.created_at).toLocaleString("en-KE", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Nairobi" })} · {how(p.method, p.provider)}
                  {p.receipt ? ` · ${p.receipt}` : ""}
                  {p.status === "failed" && p.failure_reason ? ` · ${p.failure_reason}` : ""}
                </span>
              </span>
              <span className="font-semibold text-ink">{kesAmount(p.amount)}</span>
              <StatusPill status={p.status} />
            </Link>
          ))}
        </Card>
      )}
    </div>
  );
}
