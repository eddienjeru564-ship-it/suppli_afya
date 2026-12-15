"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/distributors", label: "Distributors" },
  { href: "/admin/leads", label: "Leads" },
  { href: "/admin/payments", label: "Payments" },
  { href: "/admin/deliverables", label: "Setup work" },
];

/** Down the side on a computer, a wrapping row on a phone. */
export function AdminNav({ counts }: { counts: Partial<Record<string, number>> }) {
  const path = usePathname();
  const active = (href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));
  return (
    <nav aria-label="Dashboard" className="flex flex-wrap gap-1 lg:grid lg:gap-1">
      {NAV.map((n) => (
        <Link
          key={n.href}
          href={n.href}
          aria-current={active(n.href) ? "page" : undefined}
          className={clsx(
            "flex min-h-11 items-center gap-2 rounded-xl px-3 text-[0.92rem] font-medium transition-colors",
            active(n.href) ? "bg-forest text-cream" : "text-ink-soft hover:bg-ink/5 hover:text-ink",
          )}
        >
          {n.label}
          {counts[n.href] ? (
            <span className={clsx("ml-auto rounded-full px-2 py-0.5 text-[0.7rem] font-semibold", active(n.href) ? "bg-cream/20" : "bg-clay text-cream")}>
              {counts[n.href]}
            </span>
          ) : null}
        </Link>
      ))}
    </nav>
  );
}
