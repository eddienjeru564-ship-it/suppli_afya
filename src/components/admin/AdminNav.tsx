"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

type I = { className?: string };
const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const Overview = ({ className }: I) => (
  <svg viewBox="0 0 20 20" className={className} {...stroke} aria-hidden>
    <rect x="3" y="3" width="6" height="7" rx="1.5" />
    <rect x="11" y="3" width="6" height="4" rx="1.5" />
    <rect x="11" y="9" width="6" height="8" rx="1.5" />
    <rect x="3" y="12" width="6" height="5" rx="1.5" />
  </svg>
);
const People = ({ className }: I) => (
  <svg viewBox="0 0 20 20" className={className} {...stroke} aria-hidden>
    <circle cx="8" cy="7" r="3" />
    <path d="M2.5 16.5c.8-2.8 3-4.5 5.5-4.5s4.7 1.7 5.5 4.5M13 4.2a3 3 0 0 1 0 5.6M15 12.3c1.2.7 2 2 2.5 4.2" />
  </svg>
);
const Lead = ({ className }: I) => (
  <svg viewBox="0 0 20 20" className={className} {...stroke} aria-hidden>
    <path d="M3 4h14l-5 6.5V16l-4 1.5v-7L3 4Z" />
  </svg>
);
const Money = ({ className }: I) => (
  <svg viewBox="0 0 20 20" className={className} {...stroke} aria-hidden>
    <rect x="2.5" y="5" width="15" height="10" rx="2" />
    <circle cx="10" cy="10" r="2.2" />
    <path d="M5.5 8v4M14.5 8v4" />
  </svg>
);
const Checklist = ({ className }: I) => (
  <svg viewBox="0 0 20 20" className={className} {...stroke} aria-hidden>
    <path d="M4 5.5l1.5 1.5L8 4.5M4 11l1.5 1.5L8 10M10.5 6h6M10.5 11.5h6M4 16h12.5" />
  </svg>
);

const NAV: { href: string; label: string; icon: (p: I) => ReactNode }[] = [
  { href: "/admin", label: "Overview", icon: Overview },
  { href: "/admin/distributors", label: "Distributors", icon: People },
  { href: "/admin/leads", label: "Leads", icon: Lead },
  { href: "/admin/payments", label: "Payments", icon: Money },
  { href: "/admin/deliverables", label: "Setup work", icon: Checklist },
];

/** Down the side on a computer, a scrolling row of tabs on a phone. */
export function AdminNav({ counts }: { counts: Partial<Record<string, number>> }) {
  const path = usePathname();
  const active = (href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));
  return (
    <nav aria-label="Dashboard" className="-mx-4 flex gap-1 overflow-x-auto px-4 no-scrollbar lg:mx-0 lg:grid lg:gap-0.5 lg:overflow-visible lg:px-0">
      {NAV.map((n) => (
        <Link
          key={n.href}
          href={n.href}
          aria-current={active(n.href) ? "page" : undefined}
          className={clsx(
            "flex min-h-10 shrink-0 items-center gap-2.5 whitespace-nowrap rounded-lg px-3 text-[0.9rem] font-medium transition-colors",
            active(n.href) ? "bg-forest/[0.08] text-forest" : "text-ink-soft hover:bg-ink/[0.04] hover:text-ink",
          )}
        >
          <n.icon className="h-[18px] w-[18px] shrink-0" />
          {n.label}
          {counts[n.href] ? <span className="ml-auto rounded-full bg-clay px-1.5 py-0.5 text-[0.68rem] font-semibold tabular-nums text-cream">{counts[n.href]}</span> : null}
        </Link>
      ))}
    </nav>
  );
}
