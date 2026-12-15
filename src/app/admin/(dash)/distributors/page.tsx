import Link from "next/link";
import { requireAdmin } from "@/server/admin/auth";
import { StagePill, displayName, relativeDay } from "@/components/admin/bits";
import { adminInput } from "@/components/admin/StatefulForm";
import { Avatar, Card, Empty, PageHeader, Tabs, kesAmount, prettyPhone, shortDate } from "@/components/portal/ui";
import { STAGES, accounts, type Stage } from "@/server/admin/data";

/** A stuck query fails fast instead of holding the request for minutes. */
export const maxDuration = 30;
export const metadata = { title: "Distributors" };

export default async function Distributors(props: PageProps<"/admin/distributors">) {
  // Layouts and pages render in parallel: each page checks the session before it reads anything.
  await requireAdmin();
  const sp = await props.searchParams;
  const stage = STAGES.find((s) => s.id === sp.stage)?.id as Stage | undefined;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 60) : "";
  const [all, list] = await Promise.all([accounts({ q: q || undefined }), accounts({ stage, q: q || undefined })]);
  const count = (s?: Stage) => (s ? all.filter((a) => a.stage === s).length : all.length);
  const href = (s?: Stage) => `/admin/distributors${s ? `?stage=${s}` : ""}${q ? `${s ? "&" : "?"}q=${encodeURIComponent(q)}` : ""}`;

  return (
    <div>
      <PageHeader title="Distributors" sub="Every account: where it stands, what it's paid and what we still owe it." />
      <form className="mb-4 max-w-xl">
        {stage && <input type="hidden" name="stage" value={stage} />}
        <input name="q" defaultValue={q} type="search" aria-label="Search distributors" placeholder="Search by name, email or phone" className={adminInput} />
      </form>
      <Tabs current={href(stage)} items={[{ href: href(), label: "All", count: count() }, ...STAGES.map((s) => ({ href: href(s.id), label: s.label, count: count(s.id) }))]} />
      {list.length === 0 ? (
        <Empty title={q || stage ? "No one matches" : "No distributors yet"}>Accounts appear here as soon as someone signs up on the site.</Empty>
      ) : (
        <Card className="overflow-hidden">
          <div className="hidden grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] gap-4 border-b border-ink/10 px-5 py-2.5 text-[0.75rem] font-semibold uppercase tracking-[0.08em] text-ink-mute lg:grid">
            <span>Distributor</span>
            <span>Stage</span>
            <span>Paid until</span>
            <span>Setup</span>
            <span>Paid to date</span>
          </div>
          <ul className="divide-y divide-ink/10">
            {list.map((a) => (
              <li key={a.id}>
                <Link
                  href={`/admin/distributors/${a.id}`}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-4 py-3.5 transition-colors hover:bg-cream/60 sm:px-5 lg:grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]"
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <Avatar name={displayName(a)} />
                    <span className="min-w-0">
                      <span className="block truncate font-semibold text-ink">{displayName(a)}</span>
                      <span className="block truncate text-[0.84rem] text-ink-soft">
                        {[a.owner_name !== displayName(a) && a.owner_name, a.location, a.whatsapp && prettyPhone(a.whatsapp)].filter(Boolean).join(" · ") || a.email}
                      </span>
                    </span>
                  </span>
                  <span className="justify-self-end lg:justify-self-start">
                    <StagePill stage={a.stage} />
                  </span>
                  <span className="text-[0.86rem] text-ink-soft max-lg:hidden">{a.period_end ? shortDate(a.period_end) : "Not paid"}</span>
                  <span className="text-[0.86rem] max-lg:hidden">
                    {a.open_deliverables === 0 ? (
                      <span className="text-ink-mute">{a.first_paid_at ? "Done" : "Starts on payment"}</span>
                    ) : (
                      <span className={a.overdue_deliverables ? "font-semibold text-clay" : "text-ink-soft"}>
                        {a.open_deliverables} open{a.overdue_deliverables ? `, ${a.overdue_deliverables} overdue` : ""}
                      </span>
                    )}
                  </span>
                  <span className="text-[0.86rem] text-ink-soft max-lg:hidden">{kesAmount(a.paid_total)}</span>
                  {/* Phones: the essentials on one quiet line. */}
                  <span className="col-span-2 text-[0.8rem] text-ink-mute lg:hidden">
                    {[
                      a.period_end ? `Paid until ${shortDate(a.period_end)}` : "Not paid yet",
                      a.open_deliverables ? `${a.open_deliverables} setup items open` : null,
                      a.follow_up_on ? `Follow up ${relativeDay(a.follow_up_on)}` : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
