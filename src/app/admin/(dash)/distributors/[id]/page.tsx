import Link from "next/link";
import { requireAdmin } from "@/server/admin/auth";
import { notFound } from "next/navigation";
import { addNote, recordPayment, saveAccount, updateDeliverable } from "@/app/admin/actions";
import { Detail, Section, StagePill, StatusPill, displayName, relativeDay } from "@/components/admin/bits";
import { AdminField, StatefulForm, adminInput } from "@/components/admin/StatefulForm";
import { Card, kesAmount, longDate, prettyPhone, shortDate } from "@/components/portal/ui";
import { PLAN } from "@/config/plans";
import { site } from "@/config/site";
import { MPesa } from "@/components/ui/KeepTogether";
import { businessTypeLabel } from "@/server/distributors";
import { account, type Deliverable } from "@/server/admin/data";
import { cardsFor } from "@/server/cards";
import { CardUploads } from "@/components/admin/CardUploads";
import { db } from "@/server/db";

/** A stuck query fails fast instead of holding the request for minutes. */
export const maxDuration = 30;
export const metadata = { title: "Distributor" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NOTE_LABEL = { note: "Note", call: "Call", whatsapp: "WhatsApp", meeting: "Meeting", email: "Email" } as const;

export default async function DistributorPage(props: PageProps<"/admin/distributors/[id]">) {
  // Layouts and pages render in parallel: each page checks the session before it reads anything.
  await requireAdmin();
  const { id } = await props.params;
  if (!UUID.test(id)) notFound();
  const a = await account(id);
  if (!a) notFound();
  const d = await db();
  const [cards, [facts]] = await Promise.all([
    cardsFor(id),
    d.query<{ customers: number; orders: number; prospects: number; devices: number; last_activity: Date | null }>(
      `select (select count(*)::int from customers where workspace_id = $1) as customers,
              (select count(*)::int from orders where workspace_id = $1 and status <> 'cancelled') as orders,
              (select count(*)::int from prospects where workspace_id = $1) as prospects,
              (select count(*)::int from push_subscriptions where workspace_id = $1) as devices,
              greatest((select max(created_at) from orders where workspace_id = $1),
                       (select max(created_at) from customers where workspace_id = $1),
                       (select max(created_at) from interactions where workspace_id = $1)) as last_activity`,
      [id],
    ),
  ]);
  const cardResult = (await props.searchParams).cards;
  const name = displayName(a);
  const wa = a.whatsapp ? `https://wa.me/${a.whatsapp}` : null;
  const page = a.slug && a.onboarded_at ? `${site.url}/d/${a.slug}` : null;
  const done = a.deliverables.filter((x) => x.status === "done" || x.status === "skipped").length;
  const hasPaid = a.payments.some((p) => p.status === "succeeded");

  return (
    <div className="grid grid-cols-1 gap-10">
      <div>
        <Link href="/admin/distributors" className="inline-flex min-h-11 items-center text-[0.9rem] font-semibold text-forest">
          ← Distributors
        </Link>
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <h1 className="font-display text-[1.7rem] leading-tight text-ink sm:text-[2rem]">{name}</h1>
          <StagePill stage={a.stage} />
        </div>
        <p className="mt-1.5 text-ink-soft">
          {[a.owner_name, a.location].filter(Boolean).join(" · ")}
          {a.tags.length > 0 && <span className="ml-2 text-[0.85rem] text-ink-mute">{a.tags.map((t) => `#${t}`).join(" ")}</span>}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {wa && (
            <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center rounded-full bg-wa px-4 text-[0.9rem] font-semibold text-[#06331f]">
              WhatsApp {prettyPhone(a.whatsapp)}
            </a>
          )}
          <a href={`mailto:${a.email}`} className="inline-flex h-11 items-center rounded-full border border-ink/15 px-4 text-[0.9rem] font-semibold text-ink hover:border-ink/35">
            Email
          </a>
          {page && (
            <a href={page} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center rounded-full border border-ink/15 px-4 text-[0.9rem] font-semibold text-ink hover:border-ink/35">
              Their page
            </a>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Card className="p-5 sm:p-6">
          <h2 className="font-display text-[1.05rem] text-ink">Profile</h2>
          <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Detail label="Owner">{a.owner_name}</Detail>
            <Detail label="Business">{a.business_name}</Detail>
            <Detail label="Email">{a.email}</Detail>
            <Detail label="WhatsApp">{a.whatsapp && prettyPhone(a.whatsapp)}</Detail>
            <Detail label="Location">{a.location}</Detail>
            <Detail label="Business type">{a.business_type ? businessTypeLabel(a.business_type) : null}</Detail>
            <Detail label="Page">{a.slug ? `${site.displayDomain}/d/${a.slug}` : null}</Detail>
            <Detail label="Signed up">{longDate(a.created_at)}</Detail>
            <Detail label="Finished setup form">{a.onboarded_at ? longDate(a.onboarded_at) : "Not yet"}</Detail>
            <Detail label="Sells through">{a.channels?.length ? a.channels.join(", ") : null}</Detail>
          </dl>
        </Card>

        <div className="grid gap-4">
          <Card className="p-5 sm:p-6">
            <h2 className="font-display text-[1.05rem] text-ink">Subscription</h2>
            <dl className="mt-4 grid grid-cols-2 gap-4">
              <Detail label="Paid until">{a.period_end ? longDate(a.period_end) : "Not paid"}</Detail>
              <Detail label="Renews">{a.period_end ? relativeDay(new Date(a.period_end)) : "—"}</Detail>
              <Detail label="Paid to date">{kesAmount(a.paid_total)}</Detail>
              <Detail label="Customer since">{a.first_paid_at ? longDate(a.first_paid_at) : "Not yet"}</Detail>
            </dl>
          </Card>
          <Card className="p-5 sm:p-6">
            <h2 className="font-display text-[1.05rem] text-ink">How they use it</h2>
            <dl className="mt-4 grid grid-cols-2 gap-4">
              <Detail label="Enquiries">{String(a.usage.prospects)}</Detail>
              <Detail label="Customers">{String(a.usage.customers)}</Detail>
              <Detail label="Orders">{String(a.usage.orders)}</Detail>
              <Detail label="Sales recorded">{kesAmount(a.usage.sales)}</Detail>
              <Detail label="Last active">{a.usage.last_active ? `${shortDate(a.usage.last_active)} (${relativeDay(new Date(a.usage.last_active))})` : "No activity yet"}</Detail>
            </dl>
          </Card>
        </div>
      </div>

      <Section title="Account" id="account">
        <Card className="p-5 sm:p-6">
          <StatefulForm action={saveAccount} submit="Save">
            <input type="hidden" name="workspace_id" value={a.id} />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <AdminField label="Next follow-up">
                <input type="date" name="follow_up_on" defaultValue={a.follow_up_on ?? ""} className={adminInput} />
              </AdminField>
              <AdminField label="Looked after by">
                <input name="owner" defaultValue={a.owner ?? ""} placeholder="Who on the team" className={adminInput} />
              </AdminField>
              <AdminField label="Tags, separated by commas">
                <input name="tags" defaultValue={a.tags.join(", ")} placeholder="pilot, nairobi" className={adminInput} />
              </AdminField>
            </div>
          </StatefulForm>
        </Card>
      </Section>

      <Section
        title="Setup work"
        id="setup"
        action={hasPaid ? <span className="text-[0.85rem] text-ink-mute">{done} of {a.deliverables.length} done</span> : undefined}
      >
        {/* What the app already knows, so the checklist can be ticked without asking them. */}
        <div className="mb-3 flex flex-wrap gap-2 text-[0.82rem]">
          {(
            [
              [cards.front && cards.back ? "Cards uploaded" : cards.front || cards.back ? "One card side uploaded" : "No cards uploaded", Boolean(cards.front && cards.back)],
              [`${facts.customers} ${facts.customers === 1 ? "customer" : "customers"}`, facts.customers > 0],
              [`${facts.orders} ${facts.orders === 1 ? "order" : "orders"}`, facts.orders > 0],
              [`${facts.prospects} ${facts.prospects === 1 ? "enquiry" : "enquiries"}`, facts.prospects > 0],
              [facts.devices ? `Notifications on (${facts.devices} ${facts.devices === 1 ? "phone" : "phones"})` : "Notifications off", facts.devices > 0],
              [facts.last_activity ? `Last used ${relativeDay(facts.last_activity)}` : "Not used yet", Boolean(facts.last_activity)],
            ] as const
          ).map(([label, ok]) => (
            <span key={label} className={ok ? "rounded-full bg-forest/[0.08] px-3 py-1 font-semibold text-forest" : "rounded-full bg-ink/[0.05] px-3 py-1 text-ink-soft"}>
              {label}
            </span>
          ))}
        </div>
        {!hasPaid ? (
          <Card className="p-5 text-[0.95rem] text-ink-soft">The setup checklist starts when they make their first payment, with due dates counted from that day.</Card>
        ) : (
          <Card className="divide-y divide-ink/10 overflow-hidden">
            {a.deliverables.map((x) => (
              <DeliverableRow key={x.id} d={x} />
            ))}
          </Card>
        )}
      </Section>

      <Section title="Business cards" id="cards">
        <CardUploads workspaceId={id} cards={cards} result={typeof cardResult === "string" ? cardResult : undefined} />
      </Section>

      <Section title="Payments" id="payments">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <Card className="overflow-hidden">
            {a.payments.length === 0 ? (
              <p className="p-5 text-[0.95rem] text-ink-soft">No payments yet.</p>
            ) : (
              <ul className="divide-y divide-ink/10">
                {a.payments.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 sm:px-5">
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-ink">
                        {kesAmount(p.amount)} <span className="font-normal text-ink-soft">· {method(p.method, p.provider)}</span>
                      </span>
                      <span className="block text-[0.82rem] text-ink-mute">
                        {longDate(p.created_at)}
                        {p.receipt ? ` · ${p.receipt}` : ""}
                        {p.recorded_by ? ` · recorded by ${p.recorded_by}` : ""}
                        {p.status === "failed" && p.failure_reason ? ` · ${p.failure_reason}` : ""}
                      </span>
                    </span>
                    <StatusPill status={p.status} />
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card className="p-5 sm:p-6">
            <h3 className="font-semibold text-ink">Record a payment</h3>
            <p className="mt-1 text-[0.85rem] leading-snug text-ink-soft">
              Cash, an <MPesa /> sent straight to our till, or a bank transfer. It moves their subscription on a month and sends their receipt.
            </p>
            <StatefulForm action={recordPayment} submit="Record payment" reset className="mt-4">
              <input type="hidden" name="workspace_id" value={a.id} />
              <div className="grid grid-cols-2 gap-3">
                <AdminField label="Amount (KES)">
                  <input name="amount" inputMode="numeric" defaultValue={String(hasPaid ? PLAN.monthly : PLAN.setupFee)} className={adminInput} />
                </AdminField>
                <AdminField label="How">
                  <select name="method" className={adminInput} defaultValue="mpesa">
                    <option value="mpesa">M-Pesa</option>
                    <option value="cash">Cash</option>
                    <option value="bank">Bank</option>
                  </select>
                </AdminField>
              </div>
              <AdminField label="M-Pesa code or reference">
                <input name="receipt" placeholder="SLK4H7Q2XY" autoCapitalize="characters" className={adminInput} />
              </AdminField>
              <AdminField label="Paid from (optional)">
                <input name="phone" inputMode="tel" placeholder="0712 345 678" className={adminInput} />
              </AdminField>
            </StatefulForm>
          </Card>
        </div>
      </Section>

      <Section title="Notes and contact" id="notes">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
          <Card className="p-5 sm:p-6">
            <StatefulForm action={addNote} submit="Save note" reset>
              <input type="hidden" name="workspace_id" value={a.id} />
              <div className="grid grid-cols-2 gap-3">
                <AdminField label="Kind">
                  <select name="kind" className={adminInput} defaultValue="call">
                    {Object.entries(NOTE_LABEL).map(([k, l]) => (
                      <option key={k} value={k}>
                        {l}
                      </option>
                    ))}
                  </select>
                </AdminField>
                <AdminField label="Follow up on (optional)">
                  <input type="date" name="follow_up_on" className={adminInput} />
                </AdminField>
              </div>
              <AdminField label="What happened">
                <textarea name="body" rows={4} placeholder="Called about the QR cards. Wants 200, delivery Friday." className={adminInput} />
              </AdminField>
            </StatefulForm>
          </Card>
          <Card className="overflow-hidden">
            {a.notes.length === 0 ? (
              <p className="p-5 text-[0.95rem] text-ink-soft">No notes yet. Log every call and WhatsApp here, so anyone on the team can pick up where you left off.</p>
            ) : (
              <ol className="divide-y divide-ink/10">
                {a.notes.map((n) => (
                  <li key={n.id} className="px-4 py-3.5 sm:px-5">
                    <div className="flex flex-wrap items-center gap-2 text-[0.78rem] text-ink-mute">
                      <span className="rounded-full bg-sand px-2 py-0.5 font-semibold text-ink-soft">{NOTE_LABEL[n.kind] ?? n.kind}</span>
                      <span>{new Date(n.created_at).toLocaleString("en-KE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Nairobi" })}</span>
                      <span>· {n.author}</span>
                    </div>
                    <p className="mt-1.5 whitespace-pre-wrap text-[0.95rem] leading-relaxed text-ink">{n.body}</p>
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>
      </Section>
    </div>
  );
}

function method(m: string, provider: string) {
  const how = m === "mpesa" ? "M-Pesa" : m === "card" ? "Card" : m === "cash" ? "Cash" : m === "bank" ? "Bank" : m;
  return provider === "manual" ? `${how}, recorded by hand` : provider === "test" ? `${how} (test)` : how;
}

function DeliverableRow({ d }: { d: Deliverable }) {
  const open = d.status === "todo" || d.status === "in_progress";
  const due = d.due_on ? String(d.due_on).slice(0, 10) : "";
  const late = open && due && relativeDay(due).endsWith("ago");
  const next = (status: string, label: string, primary = false) => (
    <form action={updateDeliverable}>
      <input type="hidden" name="id" value={d.id} />
      <input type="hidden" name="status" value={status} />
      <button
        type="submit"
        className={
          primary
            ? "h-11 rounded-full bg-forest px-3.5 text-[0.84rem] font-semibold text-cream"
            : "h-11 rounded-full border border-ink/15 px-3.5 text-[0.84rem] font-semibold text-ink hover:border-ink/35"
        }
      >
        {label}
      </button>
    </form>
  );
  return (
    <div className="grid grid-cols-1 gap-3 px-4 py-3.5 sm:px-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className={open ? "font-semibold text-ink" : "font-semibold text-ink-mute line-through"}>{d.title}</span>
          <StatusPill status={d.status} />
        </div>
        <div className={`mt-0.5 text-[0.82rem] ${late ? "font-semibold text-clay" : "text-ink-mute"}`}>
          {open
            ? due
              ? `Due ${shortDate(`${due}T09:00:00+03:00`)} (${relativeDay(due)})`
              : "No due date"
            : `${d.status === "done" ? "Done" : "Skipped"} ${d.done_at ? shortDate(d.done_at) : ""}${d.done_by ? ` by ${d.done_by}` : ""}`}
          {d.note ? ` · ${d.note}` : ""}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {d.status === "todo" && next("in_progress", "Start")}
        {open && next("done", "Mark done", true)}
        {open && next("skipped", "Not needed")}
        {!open && next("todo", "Reopen")}
        {open && (
          <form action={updateDeliverable} className="flex items-center gap-1.5">
            <input type="hidden" name="id" value={d.id} />
            <label className="sr-only" htmlFor={`due-${d.id}`}>
              Due date for {d.title}
            </label>
            <input id={`due-${d.id}`} type="date" name="due_on" defaultValue={due} className="h-11 rounded-full border border-ink/15 bg-paper px-3 text-[0.84rem]" />
            <button type="submit" className="h-11 rounded-full px-2.5 text-[0.84rem] font-semibold text-forest">
              Move
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
