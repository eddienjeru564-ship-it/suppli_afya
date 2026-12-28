import Link from "next/link";
import { Fragment, Suspense } from "react";
import { goalFocus } from "@/config/onboarding";
import { communityUrl, site } from "@/config/site";
import { requirePortalAccount } from "@/server/auth";
import { db } from "@/server/db";
import { monthStats, today } from "@/server/portal";
import { CommunityInvite } from "@/components/portal/Community";
import { WelcomeSheet } from "@/components/portal/WelcomeSheet";
import { ShareLink } from "@/components/portal/ShareLink";
import { TaskList } from "@/components/portal/TaskList";
import { AppBadge } from "@/components/pwa/AppBadge";
import { InstallCard } from "@/components/pwa/InstallCard";
import { ReminderCard } from "@/components/pwa/MorningReminder";
import { pushConfigured } from "@/server/env";
import { Card } from "@/components/portal/ui";
import { Check } from "@/components/ui/icons";
import { greetingName } from "@/lib/names";
import { cardsFor } from "@/server/cards";

export const metadata = { title: "Today" };

function greeting() {
  const h = Number(new Date().toLocaleString("en-KE", { hour: "numeric", hour12: false, timeZone: "Africa/Nairobi" }));
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export default async function Dashboard() {
  const a = await requirePortalAccount();
  const w = a.workspace;
  const d = await db();
  const [tasks, stats, cards, counts] = await Promise.all([
    today(w),
    monthStats(w.id),
    cardsFor(w.id),
    d.query<{ customers: number; orders: number; prospects: number }>(
      `select (select count(*)::int from customers where workspace_id = $1) as customers,
              (select count(*)::int from orders where workspace_id = $1) as orders,
              (select count(*)::int from prospects where workspace_id = $1) as prospects`,
      [w.id],
    ),
  ]);
  const c = counts[0];
  // For two weeks after the team uploads them, a note on Today so the cards get found.
  const cardsNew = Object.values(cards).some((x) => x && Date.now() - new Date(x.updated_at).getTime() < 14 * 86400_000);
  const first = greetingName(w.owner_name);
  const url = `${site.url}/d/${w.slug}`;
  const displayUrl = `${site.displayDomain}/d/${w.slug}`;
  const isNew = c.customers + c.orders + c.prospects === 0;
  const steps = [
    // Already true: starting the checklist part-done makes the rest feel close.
    { done: true, title: "Set up your workspace", body: "" },
    { done: c.prospects > 0, title: "Share your page", body: "Your first enquiry appears here as soon as someone sends you their plan." },
    { done: c.customers > 0, title: "Add a customer you already have", body: "Start with the people who order from you regularly.", href: "/portal/customers/new" },
    { done: c.orders > 0, title: "Record an order", body: "We'll work out when they're likely to run out and remind you.", href: "/portal/orders/new" },
  ];
  const setupDone = steps.every((s) => s.done);
  const hasActivity = c.orders + c.prospects > 0;
  const date = new Date().toLocaleDateString("en-KE", { weekday: "long", day: "numeric", month: "long", timeZone: "Africa/Nairobi" });

  const checklist = !setupDone && (
    <Card className="p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-[1.15rem] text-ink">Getting started</h2>
        <span className="text-[0.8rem] font-semibold text-ink-mute">
          {steps.filter((s) => s.done).length} of {steps.length}
        </span>
      </div>
      <ol className="mt-4 grid grid-cols-1 gap-3">
        {steps.map((s, i) => (
          <li key={s.title} className="flex gap-3">
            <span
              className={
                s.done
                  ? "grid h-7 w-7 shrink-0 place-items-center rounded-full bg-forest text-cream"
                  : "grid h-7 w-7 shrink-0 place-items-center rounded-full border border-ink/20 text-[0.8rem] font-semibold text-ink-soft"
              }
            >
              {s.done ? <Check className="h-4 w-4" /> : i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <div className={s.done ? "font-medium text-ink-mute" : "font-semibold text-ink"}>
                {s.href && !s.done ? (
                  <Link href={s.href} className="-my-3 inline-block py-3 underline decoration-ink/20 underline-offset-4 hover:decoration-forest">
                    {s.title}
                  </Link>
                ) : (
                  s.title
                )}
              </div>
              {!s.done && <p className="text-[0.88rem] leading-snug text-ink-soft">{s.body}</p>}
              {i === 1 && !s.done && (
                <div className="mt-3">
                  <ShareLink url={url} displayUrl={displayUrl} channels={w.channels} />
                </div>
              )}
            </div>
          </li>
        ))}
      </ol>
    </Card>
  );

  const todayList = (
    <section>
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="font-display text-[1.15rem] text-ink">Who to talk to today</h2>
        {tasks.length > 0 && <span className="text-[0.85rem] font-medium tabular-nums text-ink-mute">{tasks.length} to do</span>}
      </div>
      <Suspense>
        <TaskList tasks={tasks} />
      </Suspense>
      <AppBadge count={tasks.length} />
    </section>
  );

  const glance = hasActivity && (
    // The money at a glance: what's owed, who's about to need more, what came in.
    <div className="grid grid-cols-3 gap-2 lg:grid-cols-1">
      <Glance label="Owed to you" kes={stats.unpaid} href="/portal/orders?status=unpaid" alert={stats.unpaid > 0} />
      <Glance label="Reorders due" value={String(stats.reordersDue)} href="/portal/customers?due=1" alert={stats.reordersDue > 0} />
      <Glance label="Paid this month" kes={stats.paid} href="/portal/orders?status=paid" />
    </div>
  );

  const month = hasActivity && (
    <section>
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="font-display text-[1.15rem] text-ink">This month</h2>
        <Link href="/portal/numbers" className="-my-3 inline-flex min-h-11 items-center text-[0.85rem] font-semibold text-forest">
          All your numbers
        </Link>
      </div>
      <Card className="divide-y divide-ink/[0.07]">
        <Stat label="New enquiries" value={String(stats.prospects)} href="/portal/prospects" />
        <Stat label="Orders" value={String(stats.orders)} href="/portal/orders" />
        <Stat label="From returning customers" value={String(stats.repeatOrders)} href="/portal/customers" />
      </Card>
      <p className="mt-3 text-[0.88rem] leading-relaxed text-ink-soft">
        {stats.orders === 0
          ? "No orders yet this month. Sharing your page on your WhatsApp status is the quickest way to change that."
          : stats.repeatOrders > 0
            ? `${stats.repeatOrders} of ${stats.orders} orders this month came from people who had bought before.`
            : "Every order this month came from someone new. Reorder reminders help them come back."}
      </p>
    </section>
  );

  const page = setupDone && (
    <section>
      <h2 className="mb-3 font-display text-[1.15rem] text-ink">Share your page</h2>
      <Card className="p-4">
        <ShareLink url={url} displayUrl={displayUrl} channels={w.channels} />
      </Card>
    </section>
  );

  return (
    <div className="grid grid-cols-1 gap-8">
      <div>
        <div className="text-[0.82rem] font-medium text-ink-mute">{date}</div>
        <h1 className="mt-1 font-display text-[1.9rem] leading-tight text-ink sm:text-[2.2rem]">
          {isNew ? `Welcome, ${first}.` : `${greeting()}, ${first}.`}
        </h1>
        <p className="mt-1.5 max-w-xl text-[0.98rem] leading-relaxed text-ink-soft">
          {isNew
            ? `Your workspace is set up around ${goalFocus(w.goals)}. Three quick steps and you're going.`
            : tasks.length
              ? `${tasks.length} ${tasks.length === 1 ? "person needs" : "people need"} you today, with ${goalFocus(w.goals, 1)} first.`
              : setupDone
                ? "Nobody needs you right now. Here's how the month is going."
                : "Nobody needs you yet. Finish the steps below and your list will fill up."}
        </p>
      </div>

      {/* Phones: one column, money first. Computers: the people on the left, the numbers beside them. */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_19rem] lg:grid-rows-[auto_auto_1fr] lg:items-start lg:gap-x-8 lg:gap-y-6">
        {glance && <div className="min-w-0 lg:col-start-2 lg:row-start-1">{glance}</div>}

        <div className="grid min-w-0 grid-cols-1 gap-8 lg:col-start-1 lg:row-span-3 lg:row-start-1">
          {/* Phones only, until installed or waved away: the app is how the morning list reaches them. */}
          <Suspense>
            <InstallCard />
          </Suspense>

          {/* Someone waiting on you comes before the checklist; on a quiet day the checklist leads. */}
          {/* Keyed, so the list keeps its state (an Undo, an open message) when the order flips. */}
          {(tasks.length > 0 ? ["today", "checklist"] : ["checklist", "today"]).map((k) => (
            <Fragment key={k}>{k === "today" ? todayList : checklist}</Fragment>
          ))}
        </div>

        {month && <div className="min-w-0 lg:col-start-2 lg:row-start-2">{month}</div>}
        {page && <div className="min-w-0 lg:col-start-2 lg:row-start-3">{page}</div>}
      </div>

      {cardsNew && (
        <Link
          href="/portal/settings#business-cards"
          className="group flex items-center justify-between gap-4 rounded-[1.25rem] bg-paper p-5 ring-1 ring-ink/[0.07] transition-shadow hover:shadow-[0_8px_24px_-14px_rgba(20,32,26,0.3)] sm:p-6"
        >
          <span className="min-w-0">
            <span className="block font-display text-[1.15rem] leading-tight text-ink">Your business cards are ready</span>
            <span className="mt-1 block text-[0.9rem] leading-snug text-ink-soft">Download the front and back to print, or share them on WhatsApp.</span>
          </span>
          <span aria-hidden className="shrink-0 text-[1.2rem] text-forest transition-transform group-hover:translate-x-0.5">→</span>
        </Link>
      )}

      {pushConfigured() && (
        <Suspense>
          <ReminderCard />
        </Suspense>
      )}

      {communityUrl && !w.community_dismissed_at && <CommunityInvite url={communityUrl} />}

      {/* Once, the first time they open the app: what each tab is for. */}
      {!w.welcomed_at && <WelcomeSheet />}
    </div>
  );
}

function Stat({ label, value, href }: { label: string; value: string; href: string }) {
  return (
    <Link href={href} className="flex min-h-12 items-center justify-between gap-3 px-4 py-2.5 transition-colors first:rounded-t-2xl last:rounded-b-2xl hover:bg-cream/70">
      <span className="text-[0.9rem] text-ink-soft">{label}</span>
      <span className="text-[1rem] font-semibold tabular-nums text-ink">{value}</span>
    </Link>
  );
}

function Glance({ label, value, kes, href, alert }: { label: string; value?: string; kes?: number; href: string; alert?: boolean }) {
  return (
    <Link
      href={href}
      className="group flex min-w-0 flex-col justify-between gap-1 rounded-2xl border border-ink/[0.08] bg-paper px-3 py-3 shadow-[0_1px_2px_rgb(22_36_28/0.04)] transition-colors hover:border-ink/20 sm:px-4 lg:py-3.5"
    >
      <div className="flex items-start gap-1.5 text-[0.74rem] font-medium leading-snug text-ink-mute sm:text-[0.8rem]">
        {alert && <span aria-hidden className="mt-[0.45em] h-1.5 w-1.5 shrink-0 rounded-full bg-[#c2542d]" />}
        {label}
      </div>
      <div className="truncate text-[1.15rem] font-semibold leading-tight tracking-[-0.01em] text-ink tabular-nums sm:text-[1.35rem]">
        {kes !== undefined ? (
          <>
            <span className="mr-1 text-[0.7rem] font-medium text-ink-mute sm:text-[0.75rem]">KES</span>
            {kes.toLocaleString("en-KE")}
          </>
        ) : (
          value
        )}
      </div>
    </Link>
  );
}
