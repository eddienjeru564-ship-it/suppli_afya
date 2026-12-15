import Link from "next/link";
import { requireAdmin } from "@/server/admin/auth";
import { StatusPill, relativeDay } from "@/components/admin/bits";
import { buttonClass } from "@/components/ui/Button";
import { Avatar, Card, Empty, PageHeader, Tabs, prettyPhone } from "@/components/portal/ui";
import { LEAD_STAGES, leads } from "@/server/admin/data";

/** A stuck query fails fast instead of holding the request for minutes. */
export const maxDuration = 30;
export const metadata = { title: "Leads" };

export default async function Leads(props: PageProps<"/admin/leads">) {
  // Layouts and pages render in parallel: each page checks the session before it reads anything.
  await requireAdmin();
  const sp = await props.searchParams;
  const stage = LEAD_STAGES.find((s) => s.id === sp.stage)?.id;
  const all = await leads();
  const list = stage ? all.filter((l) => l.stage === stage) : all.filter((l) => l.stage !== "lost" && l.stage !== "won");
  return (
    <div>
      <PageHeader
        title="Leads"
        sub="Distributors we're talking to who haven't signed up yet."
        action={
          <Link href="/admin/leads/new" className={buttonClass("primary", "md")}>
            Add a lead
          </Link>
        }
      />
      <Tabs
        current={stage ? `/admin/leads?stage=${stage}` : "/admin/leads"}
        items={[
          { href: "/admin/leads", label: "Open", count: all.filter((l) => l.stage !== "lost" && l.stage !== "won").length },
          ...LEAD_STAGES.map((s) => ({ href: `/admin/leads?stage=${s.id}`, label: s.label, count: all.filter((l) => l.stage === s.id).length })),
        ]}
      />
      {list.length === 0 ? (
        <Empty
          title={all.length ? "No one here" : "No leads yet"}
          action={
            <Link href="/admin/leads/new" className={buttonClass("primary", "md")}>
              Add your first lead
            </Link>
          }
        >
          Anyone who asks about Suppli Afya on WhatsApp, at an event or through a referral. Add them, log each conversation, and set when to follow up.
        </Empty>
      ) : (
        <Card className="divide-y divide-ink/10 overflow-hidden">
          {list.map((l) => (
            <Link key={l.id} href={`/admin/leads/${l.id}`} className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-cream/60 sm:px-5">
              <Avatar name={l.name} />
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-ink">{l.name}</span>
                  <StatusPill status={l.stage} />
                </span>
                <span className="block truncate text-[0.84rem] text-ink-soft">
                  {[l.business, l.location, l.phone && prettyPhone(l.phone), l.source].filter(Boolean).join(" · ")}
                </span>
              </span>
              {l.follow_up_on && (
                <span className={`shrink-0 text-[0.8rem] ${relativeDay(l.follow_up_on).endsWith("ago") || relativeDay(l.follow_up_on) === "today" ? "font-semibold text-clay" : "text-ink-mute"}`}>
                  {relativeDay(l.follow_up_on)}
                </span>
              )}
            </Link>
          ))}
        </Card>
      )}
    </div>
  );
}
