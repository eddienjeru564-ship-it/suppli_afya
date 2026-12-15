import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/brand/Logo";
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
    <div className="min-h-dvh bg-cream lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="border-b border-ink/10 bg-paper/70 px-4 py-4 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:border-b-0 lg:border-r lg:py-5">
        <div className="flex items-center justify-between gap-3 lg:block">
          <Link href="/admin" className="px-2" aria-label="Dashboard overview">
            <Logo />
          </Link>
          <div className="px-2 text-[0.75rem] font-semibold uppercase tracking-[0.12em] text-clay lg:mt-2">Company</div>
        </div>
        <div className="mt-4 lg:mt-8">
          <AdminNav counts={{ "/admin/deliverables": c.overdue, "/admin/leads": c.leads }} />
        </div>
        <div className="mt-4 hidden border-t border-ink/10 pt-4 text-[0.8rem] text-ink-mute lg:mt-auto lg:block">
          <div className="truncate px-2">{admin.email}</div>
          <form action={signOutAdmin}>
            <button type="submit" className="mt-1 min-h-11 px-2 font-semibold text-forest hover:underline">
              Sign out
            </button>
          </form>
        </div>
      </aside>
      <main className="min-w-0 px-4 pb-20 pt-6 sm:px-8 lg:px-10 lg:pt-10">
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
