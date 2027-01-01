import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/brand/Logo";
import { Avatar } from "@/components/portal/ui";
import { AdminNav } from "@/components/admin/AdminNav";
import { requireAdmin } from "@/server/admin/auth";
import { db } from "@/server/db";
import { signOutAdmin } from "../actions";

export const dynamic = "force-dynamic";

export default async function DashLayout({ children }: { children: ReactNode }) {
  const admin = await requireAdmin();
  const d = await db();
  const [c] = await d.query<{ overdue: number; leads: number }>(
    `select (select count(*)::int from deliverables dl where dl.status in ('todo', 'in_progress') and dl.due_on < current_date
              and exists (select 1 from subscriptions ss where ss.workspace_id = dl.workspace_id and ss.current_period_end > now() - interval '3 days')) as overdue,
            (select count(*)::int from crm_leads where stage = 'new') as leads`,
  );
  return (
    <div data-app="shell" className="min-h-dvh bg-cream lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="border-b border-ink/[0.08] bg-paper px-4 pb-2 pt-3 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:border-b-0 lg:border-r lg:px-3 lg:py-5">
        <div className="flex items-center justify-between gap-3 lg:px-3">
          <Link href="/admin" aria-label="Dashboard overview" className="flex items-center gap-2">
            <Logo className="h-7" />
          </Link>
          <span className="rounded-md border border-ink/10 px-1.5 py-0.5 text-[0.68rem] font-semibold uppercase tracking-[0.08em] text-ink-mute">Team</span>
        </div>
        <div className="mt-3 lg:mt-8">
          <AdminNav counts={{ "/admin/deliverables": c.overdue, "/admin/leads": c.leads }} />
        </div>
        <div className="mt-auto hidden border-t border-ink/[0.08] px-2 pt-4 lg:block">
          <div className="flex items-center gap-3">
            <Avatar name={admin.email.split("@")[0].replace(/[._-]+/g, " ")} size="sm" />
            <div className="min-w-0 truncate text-[0.82rem] text-ink-soft">{admin.email}</div>
          </div>
          <form action={signOutAdmin}>
            <button type="submit" className="mt-2 min-h-10 rounded-lg px-1 text-[0.85rem] font-medium text-ink-soft hover:text-ink">
              Sign out
            </button>
          </form>
        </div>
      </aside>
      <main className="min-w-0 px-4 pb-20 pt-6 sm:px-8 lg:px-10 lg:pt-9">
        <div className="mx-auto max-w-6xl">{children}</div>
        <form action={signOutAdmin} className="mt-12 text-center lg:hidden">
          <span className="text-[0.8rem] text-ink-mute">{admin.email} · </span>
          <button type="submit" className="min-h-11 text-[0.85rem] font-semibold text-forest">
            Sign out
          </button>
        </form>
      </main>
    </div>
  );
}
