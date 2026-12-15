import clsx from "clsx";
import Link from "next/link";
import type { ReactNode } from "react";

export const kesAmount = (n: number) => `KES ${Math.round(n).toLocaleString("en-KE")}`;
export const shortDate = (d: Date | string | null) =>
  d ? new Date(d).toLocaleDateString("en-KE", { day: "numeric", month: "short" }) : "";
export const longDate = (d: Date | string | null) =>
  d ? new Date(d).toLocaleDateString("en-KE", { day: "numeric", month: "long", year: "numeric" }) : "";
export const prettyPhone = (p: string | null) => {
  if (!p) return "";
  const l = p.startsWith("254") ? `0${p.slice(3)}` : p;
  return l.length === 10 ? `${l.slice(0, 4)} ${l.slice(4, 7)} ${l.slice(7)}` : l;
};

export function PageHeader({ title, sub, action }: { title: string; sub?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="font-display text-[1.75rem] leading-tight text-ink sm:text-[2rem]">{title}</h1>
        {sub && <div className="mt-1 text-[0.95rem] text-ink-soft">{sub}</div>}
      </div>
      {action}
    </div>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={clsx("rounded-2xl border border-ink/[0.08] bg-paper shadow-[0_1px_2px_rgb(22_36_28/0.04)]", className)}>{children}</div>;
}

export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-[1.25rem] border border-dashed border-ink/15 px-6 py-12 text-center">
      <div className="font-display text-[1.4rem] text-ink">{title}</div>
      {children && <div className="mx-auto mt-2 max-w-md text-[0.95rem] leading-relaxed text-ink-soft">{children}</div>}
      {action && <div className="mt-6 flex justify-center">{action}</div>}
    </div>
  );
}

/** Each status is a coloured dot and a word, never a block of colour: calm in a long list. */
const TONES = {
  new: "bg-[#2f7d4f]",
  contacted: "bg-[#8a8f87]",
  converted: "bg-forest",
  closed: "bg-[#b5b8b2]",
  unpaid: "bg-[#c2542d]",
  paid: "bg-[#2f7d4f]",
  delivered: "bg-forest",
  cancelled: "bg-[#b5b8b2]",
  reorder: "bg-[#c48b2c]",
  payment: "bg-[#c2542d]",
  checkin: "bg-[#5b7fa6]",
  quiet: "bg-[#8a8f87]",
} as const;

const LABELS: Record<string, string> = {
  new: "New",
  contacted: "Contacted",
  converted: "Customer",
  closed: "Closed",
  unpaid: "Unpaid",
  paid: "Paid",
  delivered: "Delivered",
  cancelled: "Cancelled",
  reorder: "Reorder due",
  payment: "Unpaid",
  checkin: "Check in",
  quiet: "Gone quiet",
};

export function Pill({ tone }: { tone: keyof typeof TONES }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-ink/10 bg-paper px-2 py-[0.15rem] text-[0.72rem] font-medium text-ink-soft">
      <span aria-hidden className={clsx("h-1.5 w-1.5 rounded-full", TONES[tone])} />
      {LABELS[tone]}
    </span>
  );
}

export function Tabs({ items, current }: { items: { href: string; label: string; count?: number }[]; current: string }) {
  return (
    // Wraps rather than scrolling sideways, so every filter is visible on a small phone.
    <div className="mb-5 flex flex-wrap gap-1.5">
      {items.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={t.href === current ? "page" : undefined}
          className={clsx(
            "inline-flex min-h-9 items-center rounded-full border px-3.5 text-[0.85rem] font-medium transition-colors",
            t.href === current ? "border-ink bg-ink text-paper" : "border-ink/10 bg-paper text-ink-soft hover:border-ink/25 hover:text-ink",
          )}
        >
          {t.label}
          {t.count !== undefined && <span className={clsx("ml-1.5 tabular-nums", t.href === current ? "text-paper/60" : "text-ink-mute")}>{t.count}</span>}
        </Link>
      ))}
    </div>
  );
}

export function Row({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return (
    <Link
      href={href}
      className={clsx("flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-cream/60 sm:px-5", className)}
    >
      {children}
    </Link>
  );
}

/** Calm tints, one per person, always the same for the same name. */
const AVATAR = [
  "bg-[#e3ece4] text-[#24543a]",
  "bg-[#f1e4d8] text-[#7a3f1f]",
  "bg-[#e2e8f0] text-[#2d4a6b]",
  "bg-[#efe6cf] text-[#6b4e12]",
  "bg-[#ebe3ee] text-[#5a3566]",
  "bg-[#e0ecec] text-[#1f5a5a]",
];

export function initials(name: string) {
  const parts = name.replace(/[^\p{L}\s'-]/gu, " ").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

export function avatarTone(name: string) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return AVATAR[h % AVATAR.length];
}

export function Avatar({ name, size = "md" }: { name: string; size?: "sm" | "md" }) {
  return (
    <span
      aria-hidden
      className={clsx(
        "grid shrink-0 place-items-center rounded-full font-semibold tracking-[0.02em]",
        size === "sm" ? "h-8 w-8 text-[0.72rem]" : "h-10 w-10 text-[0.82rem]",
        avatarTone(name),
      )}
    >
      {initials(name)}
    </span>
  );
}
