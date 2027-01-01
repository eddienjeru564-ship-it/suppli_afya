"use client";

import clsx from "clsx";
import { motion } from "motion/react";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Logo } from "@/components/brand/Logo";
import { PortalRuntime } from "@/components/pwa/PortalRuntime";
import { promptInstall, usePwa } from "@/components/pwa/store";
import { Avatar } from "./ui";

const NAV = [
  { href: "/portal", label: "Today", icon: IconToday },
  { href: "/portal/prospects", label: "Enquiries", icon: IconProspects },
  { href: "/portal/orders", label: "Orders", icon: IconOrders },
  { href: "/portal/customers", label: "Customers", icon: IconCustomers },
];

export function PortalShell({
  children,
  businessName,
  ownerName,
  newProspects,
  banner,
}: {
  children: ReactNode;
  businessName: string;
  ownerName: string;
  newProspects: number;
  banner?: ReactNode;
}) {
  const path = usePathname();
  const active = (href: string) => (href === "/portal" ? path === "/portal" : path.startsWith(href));
  const pwa = usePwa();

  return (
    <div data-app="shell" className="min-h-dvh bg-cream lg:grid lg:grid-cols-[16rem_1fr]">
      {/* desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-ink/[0.08] bg-paper px-3 py-5 lg:flex">
        <Link href="/portal" className="px-3">
          <Logo className="h-7" />
        </Link>
        <nav className="mt-8 grid gap-0.5">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={clsx(
                "flex min-h-10 items-center gap-3 rounded-lg px-3 text-[0.92rem] font-medium transition-colors",
                active(n.href) ? "bg-forest/[0.08] text-forest" : "text-ink-soft hover:bg-ink/[0.04] hover:text-ink",
              )}
            >
              <n.icon className="h-[18px] w-[18px]" />
              {n.label}
              {n.href === "/portal/prospects" && newProspects > 0 && (
                <span
                  className={clsx(
                    "ml-auto rounded-full px-1.5 py-0.5 text-[0.7rem] font-semibold tabular-nums",
                    "bg-clay text-cream",
                  )}
                >
                  {newProspects}
                </span>
              )}
            </Link>
          ))}
        </nav>
        <div className="mt-auto grid gap-1">
          {pwa.canPrompt && pwa.platform === "desktop" && (
            <button
              type="button"
              onClick={promptInstall}
              className="flex min-h-10 items-center gap-3 rounded-lg px-3 text-left text-[0.92rem] font-medium text-ink-soft transition-colors hover:bg-ink/[0.04] hover:text-ink"
            >
              <IconInstall className="h-[18px] w-[18px]" />
              Install the app
            </button>
          )}
          <Link
            href="/portal/settings"
            className={clsx(
              "flex min-h-10 items-center gap-3 rounded-lg px-3 text-[0.92rem] font-medium transition-colors",
              active("/portal/settings") ? "bg-forest/[0.08] text-forest" : "text-ink-soft hover:bg-ink/[0.04] hover:text-ink",
            )}
          >
            <IconSettings className="h-[18px] w-[18px]" />
            Settings
          </Link>
          {/* Whose workspace this is, at the foot of the sidebar. */}
          <div className="mt-3 flex items-center gap-3 border-t border-ink/[0.08] px-2 pt-4">
            <Avatar name={ownerName || businessName || "Suppli Afya"} size="sm" />
            <div className="min-w-0 leading-tight">
              <div className="truncate text-[0.86rem] font-semibold text-ink">{businessName || ownerName}</div>
              {businessName && ownerName && <div className="truncate text-[0.78rem] text-ink-mute">{ownerName}</div>}
            </div>
          </div>
        </div>
      </aside>

      <div className="min-w-0 overflow-x-clip">
        {/* phone header */}
        <header className="sticky top-0 z-30 border-b border-ink/[0.08] bg-paper/90 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-[env(safe-area-inset-top)] backdrop-blur lg:hidden">
          <div className="flex h-14 items-center justify-between">
            <Link href="/portal" aria-label="Today" className="flex min-h-11 items-center">
              <Logo className="h-7" />
            </Link>
            <Link
              href="/portal/settings"
              aria-label="Settings and your account"
              aria-current={active("/portal/settings") ? "page" : undefined}
              className="group grid h-11 w-11 place-items-center rounded-full"
            >
              <span
                className={clsx(
                  "grid h-9 w-9 place-items-center rounded-full transition-[background-color,color,transform] duration-200 group-active:scale-95",
                  active("/portal/settings") ? "bg-forest text-cream" : "bg-forest/[0.07] text-forest group-hover:bg-forest/[0.12]",
                )}
              >
                <IconProfile className="h-[19px] w-[19px]" />
              </span>
            </Link>
          </div>
        </header>
        <div className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-20 lg:top-0">
          <PortalRuntime />
        </div>
        {banner}
        <main className="mx-auto max-w-6xl px-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] pt-6 sm:px-6 lg:px-10 lg:pb-16 lg:pt-10">
          {children}
        </main>
      </div>

      {/* phone tab bar */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-30 grid select-none grid-cols-4 border-t border-ink/10 bg-paper/95 pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] backdrop-blur lg:hidden"
      >
        {NAV.map((n) => (
          <Link
            key={n.href}
            href={n.href}
            aria-current={active(n.href) ? "page" : undefined}
            className={clsx(
              "relative flex min-h-[3.75rem] flex-col items-center justify-center gap-1 text-[0.7rem] font-semibold transition-colors active:opacity-70",
              active(n.href) ? "text-forest" : "text-ink-mute",
            )}
          >
            <TabIcon active={active(n.href)}>
              <n.icon className="h-5 w-5" />
            </TabIcon>
            {n.label}
            {n.href === "/portal/prospects" && newProspects > 0 && (
              <span className="absolute right-[24%] top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-clay px-1 text-[0.6rem] text-cream">
                {newProspects}
              </span>
            )}
          </Link>
        ))}
      </nav>
    </div>
  );
}

type I = { className?: string };
export function IconToday({ className }: I) {
  return (
    <svg viewBox="0 0 20 20" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <rect x="3" y="4" width="14" height="13" rx="3" />
      <path d="M3 8h14M7 2.5v3M13 2.5v3M7 12l2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
export function IconProspects({ className }: I) {
  return (
    <svg viewBox="0 0 20 20" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <path
        d="M3 5.5A2.5 2.5 0 0 1 5.5 3h9A2.5 2.5 0 0 1 17 5.5v6A2.5 2.5 0 0 1 14.5 14H9l-4 3v-3.2A2.5 2.5 0 0 1 3 11.5v-6Z"
        strokeLinejoin="round"
      />
      <path d="M7 7.5h6M7 10h4" strokeLinecap="round" />
    </svg>
  );
}
export function IconOrders({ className }: I) {
  return (
    <svg viewBox="0 0 20 20" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <path d="M4 6h12l-1 10.5a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 5 16.5L4 6Z" strokeLinejoin="round" />
      <path d="M7.5 6V5a2.5 2.5 0 0 1 5 0v1" />
    </svg>
  );
}
/** The account button: a head and shoulders, drawn to match the tab bar icons. */
export function IconProfile({ className }: I) {
  return (
    <svg viewBox="0 0 20 20" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <circle cx="10" cy="7" r="3.25" />
      <path d="M4 17c.9-3.1 3.2-5 6-5s5.1 1.9 6 5" strokeLinecap="round" />
    </svg>
  );
}
export function IconCustomers({ className }: I) {
  return (
    <svg viewBox="0 0 20 20" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <circle cx="8" cy="7" r="3" />
      <path d="M2.5 16.5c.8-2.8 3-4.5 5.5-4.5s4.7 1.7 5.5 4.5" strokeLinecap="round" />
      <path d="M13 4.2a3 3 0 0 1 0 5.6M15 12.3c1.2.7 2 2 2.5 4.2" strokeLinecap="round" />
    </svg>
  );
}
// A gear, not rays: rays read as a light/dark switch.
function IconSettings({ className }: I) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden>
      <path
        d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

/** The tab's icon, with a pill behind the current one that slides between tabs, and a pulse while the next page loads. */
function TabIcon({ active, children }: { active: boolean; children: ReactNode }) {
  const { pending } = useLinkStatus();
  return (
    <span className="relative grid h-7 w-14 place-items-center">
      {active && (
        <motion.span
          layoutId="tab-pill"
          className="absolute inset-0 rounded-full bg-sage-soft"
          transition={{ type: "spring", stiffness: 500, damping: 40 }}
        />
      )}
      <span className={clsx("relative transition-opacity", pending && "animate-pulse opacity-60")}>{children}</span>
    </span>
  );
}

function IconInstall({ className }: I) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19h14" />
    </svg>
  );
}
