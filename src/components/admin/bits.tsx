import clsx from "clsx";
import Link from "next/link";
import type { ReactNode } from "react";
import type { Stage } from "@/server/admin/data";
import { STAGE_LABEL } from "@/server/admin/data";

const STAGE_DOT: Record<Stage, string> = {
  signed_up: "bg-[#b5b8b2]",
  setting_up: "bg-[#c48b2c]",
  live: "bg-[#2f7d4f]",
  renewing: "bg-[#c2542d]",
  lapsed: "bg-ink",
};

/** One quiet shape for every status: a coloured dot and a word. */
function Dot({ tone, children }: { tone: string; children: ReactNode }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-ink/10 bg-paper px-2 py-[0.15rem] text-[0.72rem] font-medium text-ink-soft">
      <span aria-hidden className={clsx("h-1.5 w-1.5 rounded-full", tone)} />
      {children}
    </span>
  );
}

export function StagePill({ stage }: { stage: Stage }) {
  return <Dot tone={STAGE_DOT[stage]}>{STAGE_LABEL[stage]}</Dot>;
}

export function StatusPill({ status }: { status: string }) {
  const tone =
    status === "succeeded" || status === "done" || status === "won"
      ? "bg-[#2f7d4f]"
      : status === "failed" || status === "lost"
        ? "bg-[#c2542d]"
        : status === "in_progress" || status === "demo" || status === "pending"
          ? "bg-[#c48b2c]"
          : status === "new"
            ? "bg-[#5b7fa6]"
            : "bg-[#b5b8b2]";
  const label =
    ({ succeeded: "Paid", failed: "Failed", pending: "Pending", todo: "To do", in_progress: "In progress", done: "Done", skipped: "Skipped", new: "New", contacted: "Contacted", demo: "Demo given", won: "Signed up", lost: "Not now" } as Record<string, string>)[status] ?? status;
  return <Dot tone={tone}>{label}</Dot>;
}

export function Stat({ label, value, sub, href, alert }: { label: string; value: string; sub?: ReactNode; href?: string; alert?: boolean }) {
  const body = (
    <>
      <div className="flex items-center gap-1.5 text-[0.78rem] font-medium text-ink-mute">
        {alert && <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[#c2542d]" />}
        {label}
      </div>
      <div className="mt-1.5 text-[1.5rem] font-semibold leading-tight tracking-[-0.015em] text-ink tabular-nums">{value}</div>
      {sub && <div className="mt-0.5 text-[0.8rem] text-ink-mute">{sub}</div>}
    </>
  );
  const cls = "block min-w-0 rounded-2xl border border-ink/[0.08] bg-paper p-4 shadow-[0_1px_2px_rgb(22_36_28/0.04)] transition-colors hover:border-ink/20";
  return href ? (
    <Link href={href} className={cls}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export function Section({ title, action, children, id }: { title: string; action?: ReactNode; children: ReactNode; id?: string }) {
  return (
    <section id={id} className="scroll-mt-6">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="font-display text-[1.15rem] text-ink">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** A label and its value in a profile. */
export function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[0.78rem] font-medium text-ink-mute">{label}</dt>
      <dd className="mt-0.5 break-words text-[0.95rem] text-ink">{children || <span className="text-ink-mute">Not given</span>}</dd>
    </div>
  );
}

const nairobiDay = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Africa/Nairobi" });
/** Days between two YYYY-MM-DD calendar dates. */
const dayDiff = (a: string, b: string) => Math.round((Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`)) / 86400_000);

/** "today", "in 3 days", "5 days ago", by the Nairobi calendar: for due dates, follow-ups and events. */
export function relativeDay(d: string | Date | null) {
  if (!d) return "";
  const day = typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : nairobiDay(new Date(d));
  const n = dayDiff(day, nairobiDay(new Date()));
  if (n === 0) return "today";
  if (n === 1) return "tomorrow";
  if (n === -1) return "yesterday";
  return n > 0 ? `in ${n} days` : `${-n} days ago`;
}

export const displayName = (a: { business_name: string | null; owner_name: string | null; email?: string }) =>
  a.business_name || a.owner_name || a.email || "Unnamed";
