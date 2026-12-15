import clsx from "clsx";
import Link from "next/link";
import type { ReactNode } from "react";
import type { Stage } from "@/server/admin/data";
import { STAGE_LABEL } from "@/server/admin/data";

const STAGE_TONE: Record<Stage, string> = {
  signed_up: "bg-ink/[0.06] text-ink-soft",
  setting_up: "bg-[#f3e3c3] text-[#7a5412]",
  live: "bg-sage-soft text-forest",
  renewing: "bg-clay-soft text-clay",
  lapsed: "bg-ink text-cream",
};

export function StagePill({ stage }: { stage: Stage }) {
  return <span className={clsx("whitespace-nowrap rounded-full px-2 py-0.5 text-[0.72rem] font-semibold", STAGE_TONE[stage])}>{STAGE_LABEL[stage]}</span>;
}

export function StatusPill({ status }: { status: string }) {
  const tone =
    status === "succeeded" || status === "done" || status === "won"
      ? "bg-sage-soft text-forest"
      : status === "failed" || status === "lost"
        ? "bg-clay-soft text-clay"
        : status === "in_progress" || status === "demo"
          ? "bg-[#f3e3c3] text-[#7a5412]"
          : status === "skipped"
            ? "bg-ink/[0.06] text-ink-mute"
            : "bg-ink/[0.06] text-ink-soft";
  const label =
    ({ succeeded: "Paid", failed: "Failed", pending: "Pending", todo: "To do", in_progress: "In progress", done: "Done", skipped: "Skipped", new: "New", contacted: "Contacted", demo: "Demo given", won: "Signed up", lost: "Not now" } as Record<string, string>)[status] ?? status;
  return <span className={clsx("whitespace-nowrap rounded-full px-2 py-0.5 text-[0.72rem] font-semibold", tone)}>{label}</span>;
}

export function Stat({ label, value, sub, href, alert }: { label: string; value: string; sub?: ReactNode; href?: string; alert?: boolean }) {
  const body = (
    <>
      <div className={clsx("text-[0.78rem] font-semibold", alert ? "text-clay" : "text-ink-mute")}>{label}</div>
      <div className="mt-1 font-display text-[1.7rem] leading-tight text-ink">{value}</div>
      {sub && <div className="mt-0.5 text-[0.8rem] text-ink-mute">{sub}</div>}
    </>
  );
  const cls = clsx(
    "block min-w-0 rounded-[1.1rem] border p-4 transition-colors",
    alert ? "border-clay/25 bg-[#f6e9df] hover:border-clay/50" : "border-ink/10 bg-paper hover:border-ink/25",
  );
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
        <h2 className="font-display text-[1.45rem] text-ink">{title}</h2>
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
      <dt className="text-[0.75rem] font-semibold uppercase tracking-[0.1em] text-ink-mute">{label}</dt>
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
