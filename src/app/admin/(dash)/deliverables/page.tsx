import Link from "next/link";
import { requireAdmin } from "@/server/admin/auth";
import { updateDeliverable } from "@/app/admin/actions";
import { displayName, relativeDay } from "@/components/admin/bits";
import { Card, Empty, PageHeader, shortDate } from "@/components/portal/ui";
import { DELIVERABLES, openDeliverables } from "@/server/admin/data";

/** A stuck query fails fast instead of holding the request for minutes. */
export const maxDuration = 30;
export const metadata = { title: "Setup work" };

/** Everything owed for setup fees, one card per distributor, the most overdue distributor first. */
export default async function SetupWork() {
  // Layouts and pages render in parallel: each page checks the session before it reads anything.
  await requireAdmin();
  const list = await openDeliverables();
  const isLate = (due: string | null) => Boolean(due && relativeDay(due).endsWith("ago"));
  const groups = new Map<string, typeof list>();
  for (const d of list) groups.set(d.workspace_id, [...(groups.get(d.workspace_id) ?? []), d]);
  const ordered = [...groups.values()].sort((a, b) => (a[0].due_on ?? "9999").localeCompare(b[0].due_on ?? "9999"));
  const late = list.filter((d) => isLate(d.due_on)).length;

  return (
    <div>
      <PageHeader
        title="Setup work"
        sub={
          list.length
            ? `${list.length} items owed to ${groups.size} ${groups.size === 1 ? "distributor" : "distributors"}${late ? `, ${late} overdue` : ""}.`
            : "What we owe each distributor for their setup fee."
        }
      />
      {list.length === 0 ? (
        <Empty title="Nothing owed">When a distributor pays, their setup checklist appears here with due dates.</Empty>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {ordered.map((items) => {
            const first = items[0];
            const done = DELIVERABLES.length - items.length;
            return (
              <Card key={first.workspace_id} className="overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/10 px-4 py-3.5 sm:px-5">
                  <Link href={`/admin/distributors/${first.workspace_id}#setup`} className="min-w-0 font-display text-[1.05rem] text-ink hover:underline">
                    {displayName(first)}
                  </Link>
                  <div className="flex items-center gap-3 text-[0.82rem] text-ink-mute">
                    <span>
                      {done} of {DELIVERABLES.length} done
                    </span>
                    <span className="block h-1.5 w-24 overflow-hidden rounded-full bg-ink/10" aria-hidden>
                      <span className="block h-full rounded-full bg-forest" style={{ width: `${(done / DELIVERABLES.length) * 100}%` }} />
                    </span>
                  </div>
                </div>
                <ul className="divide-y divide-ink/10">
                  {items.map((d) => (
                    <li key={d.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 sm:px-5">
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold text-ink">
                          {d.title}
                          {d.status === "in_progress" && <span className="ml-2 rounded-full bg-[#f3e3c3] px-2 py-0.5 text-[0.7rem] font-semibold text-[#7a5412]">In progress</span>}
                        </span>
                        <span className={`block text-[0.82rem] ${isLate(d.due_on) ? "font-semibold text-clay" : "text-ink-mute"}`}>
                          {d.due_on ? `Due ${shortDate(`${d.due_on}T09:00:00+03:00`)} (${relativeDay(d.due_on)})` : "No due date"}
                        </span>
                      </span>
                      <form action={updateDeliverable}>
                        <input type="hidden" name="id" value={d.id} />
                        <input type="hidden" name="status" value="done" />
                        <button type="submit" aria-label={`Mark done: ${d.title} for ${displayName(first)}`} className="h-11 rounded-full bg-forest px-4 text-[0.85rem] font-semibold text-cream">
                          Mark done
                        </button>
                      </form>
                    </li>
                  ))}
                </ul>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
