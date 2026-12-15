import { PLAN } from "@/config/plans";
import { db } from "../db";

/**
 * Everything the company dashboard reads. One account per distributor workspace; the stage is
 * worked out from what's true (paid, set up, renewing, lapsed), never typed in by hand, so it can't
 * drift from reality.
 */

/** Days of access after a period ends, as in auth.ts. */
const GRACE_DAYS = 3;
/** A renewal this close counts as "renewing". */
const RENEW_WINDOW_DAYS = 7;

export type Stage = "signed_up" | "setting_up" | "live" | "renewing" | "lapsed";

export const STAGES: { id: Stage; label: string; hint: string }[] = [
  { id: "signed_up", label: "Signed up", hint: "Created an account, hasn't paid" },
  { id: "setting_up", label: "Setting up", hint: "Paid; setup still has open items" },
  { id: "live", label: "Live", hint: "Paid and fully set up" },
  { id: "renewing", label: "Renewing", hint: "Period ends within a week, or in grace" },
  { id: "lapsed", label: "Lapsed", hint: "Period ended, not renewed" },
];
export const STAGE_LABEL = Object.fromEntries(STAGES.map((s) => [s.id, s.label])) as Record<Stage, string>;

/** What the setup fee pays for, in the order the team does it. Due dates count from the first payment. */
export const DELIVERABLES: { key: string; title: string; days: number }[] = [
  { key: "kickoff_call", title: "Welcome call: products, prices, delivery areas", days: 1 },
  { key: "shop_built", title: "Shop built: products and prices added", days: 2 },
  { key: "page_live", title: "Branded page checked and live", days: 3 },
  { key: "customers_imported", title: "Existing customers moved in", days: 3 },
  { key: "cards_designed", title: "QR business cards designed and approved", days: 4 },
  { key: "cards_delivered", title: "QR business cards printed and delivered", days: 7 },
  { key: "app_installed", title: "App installed on their phone, first follow-ups shown", days: 7 },
  { key: "week_one_checkin", title: "First-week check-in", days: 10 },
];
export const DELIVERABLE_STATUSES = ["todo", "in_progress", "done", "skipped"] as const;
export type DeliverableStatus = (typeof DELIVERABLE_STATUSES)[number];

const STAGE_SQL = `
  case
    when s.workspace_id is null or s.current_period_end is null then 'signed_up'
    when s.current_period_end < now() - interval '${GRACE_DAYS} days' then 'lapsed'
    when s.current_period_end < now() + interval '${RENEW_WINDOW_DAYS} days' then 'renewing'
    when w.onboarded_at is null or exists (
      select 1 from deliverables dl where dl.workspace_id = w.id and dl.status in ('todo', 'in_progress')
    ) or not exists (select 1 from deliverables dl where dl.workspace_id = w.id) then 'setting_up'
    else 'live'
  end`;

export interface AccountRow {
  id: string;
  email: string;
  owner_name: string | null;
  business_name: string | null;
  location: string | null;
  whatsapp: string | null;
  slug: string | null;
  created_at: Date;
  onboarded_at: Date | null;
  period_end: Date | null;
  stage: Stage;
  paid_total: number;
  first_paid_at: Date | null;
  open_deliverables: number;
  overdue_deliverables: number;
  follow_up_on: string | null;
  tags: string[];
  last_note_at: Date | null;
}

const ACCOUNT_SELECT = `
  select w.id, u.email, w.owner_name, w.business_name, w.location, w.whatsapp, w.slug, w.created_at, w.onboarded_at,
         s.current_period_end as period_end, ${STAGE_SQL} as stage,
         coalesce((select sum(p.amount) from payments p where p.workspace_id = w.id and p.status = 'succeeded'), 0)::int as paid_total,
         (select min(p.created_at) from payments p where p.workspace_id = w.id and p.status = 'succeeded') as first_paid_at,
         (select count(*)::int from deliverables dl where dl.workspace_id = w.id and dl.status in ('todo', 'in_progress')) as open_deliverables,
         (select count(*)::int from deliverables dl where dl.workspace_id = w.id and dl.status in ('todo', 'in_progress') and dl.due_on < current_date) as overdue_deliverables,
         to_char(c.follow_up_on, 'YYYY-MM-DD') as follow_up_on, coalesce(c.tags, '[]'::jsonb) as tags,
         (select max(n.created_at) from crm_notes n where n.workspace_id = w.id) as last_note_at
    from workspaces w
    join users u on u.id = w.owner_id
    left join subscriptions s on s.workspace_id = w.id
    left join crm_accounts c on c.workspace_id = w.id`;

/**
 * Gives every paid account its setup checklist. Pages read through this, so it runs once at a time
 * per server and at most once a minute: concurrent copies of the same inserts would only queue
 * behind each other. A single account (its first payment) is always done at once.
 */
let sweep: { at: number; run: Promise<void> } | null = null;
export async function ensureDeliverables(workspaceId?: string): Promise<void> {
  if (workspaceId) return createDeliverables(workspaceId);
  if (sweep && Date.now() - sweep.at < 60_000) return sweep.run;
  const run = createDeliverables().catch((e) => {
    sweep = null;
    throw e;
  });
  sweep = { at: Date.now(), run };
  return run;
}

/** The inserts themselves, idempotent: each item once per account, due from its first payment. */
async function createDeliverables(workspaceId?: string) {
  const d = await db();
  for (const [i, x] of DELIVERABLES.entries()) {
    await d.query(
      // Counted from the first payment, or from today for an account that paid before the checklist
      // existed, so nobody starts with a list that's overdue on day one.
      `insert into deliverables (workspace_id, key, title, due_on, sort)
       select p.workspace_id, $1, $2,
              greatest((min(p.created_at) at time zone 'Africa/Nairobi')::date, (now() at time zone 'Africa/Nairobi')::date) + $3::int, $4
         from payments p where p.status = 'succeeded' and ($5::uuid is null or p.workspace_id = $5::uuid) group by p.workspace_id
       on conflict (workspace_id, key) do nothing`,
      [x.key, x.title, x.days, i, workspaceId ?? null],
    );
  }
}

export async function accounts(opts: { stage?: Stage; q?: string } = {}): Promise<AccountRow[]> {
  await ensureDeliverables();
  const d = await db();
  const params: unknown[] = [];
  const where: string[] = [];
  if (opts.q) {
    params.push(`%${opts.q.toLowerCase()}%`);
    where.push(
      `(lower(coalesce(w.owner_name, '')) like $${params.length} or lower(coalesce(w.business_name, '')) like $${params.length}
        or lower(u.email) like $${params.length} or coalesce(w.whatsapp, '') like $${params.length} or lower(coalesce(w.slug, '')) like $${params.length})`,
    );
  }
  const rows = await d.query<AccountRow>(
    `select * from (${ACCOUNT_SELECT} ${where.length ? `where ${where.join(" and ")}` : ""}) a
      ${opts.stage ? `where a.stage = $${params.push(opts.stage)}` : ""}
      order by a.created_at desc limit 1000`,
    params,
  );
  return rows;
}

export async function account(id: string) {
  await ensureDeliverables();
  const d = await db();
  const [a] = await d.query<AccountRow & { business_type: string | null; channels: string[]; goals: string[]; owner: string | null }>(
    `select a.*, w.business_type, w.channels, w.goals, c.owner from (${ACCOUNT_SELECT} where w.id = $1) a
       join workspaces w on w.id = a.id left join crm_accounts c on c.workspace_id = a.id`,
    [id],
  );
  if (!a) return null;
  const [payments, deliverables, notes, usage] = await Promise.all([
    d.query<PaymentLine>(`select ${PAYMENT_COLUMNS} from payments p where p.workspace_id = $1 order by p.created_at desc`, [id]),
    d.query<Deliverable>(`select dl.id, dl.workspace_id, dl.key, dl.title, dl.status, to_char(dl.due_on, 'YYYY-MM-DD') as due_on, dl.done_at, dl.done_by, dl.note, dl.sort from deliverables dl where dl.workspace_id = $1 order by dl.sort, dl.created_at`, [id]),
    d.query<Note>(`select * from crm_notes where workspace_id = $1 order by created_at desc limit 200`, [id]),
    d.query<Usage>(
      `select (select count(*)::int from prospects where workspace_id = $1) as prospects,
              (select count(*)::int from customers where workspace_id = $1) as customers,
              (select count(*)::int from orders where workspace_id = $1 and status <> 'cancelled') as orders,
              (select coalesce(sum(total), 0)::int from orders where workspace_id = $1 and status in ('paid', 'delivered')) as sales,
              greatest((select max(created_at) from prospects where workspace_id = $1),
                       (select max(created_at) from orders where workspace_id = $1),
                       (select max(created_at) from interactions where workspace_id = $1)) as last_active`,
      [id],
    ),
  ]);
  return { ...a, payments, deliverables, notes, usage: usage[0] };
}

export interface Usage {
  prospects: number;
  customers: number;
  orders: number;
  sales: number;
  last_active: Date | null;
}

export interface Deliverable {
  id: string;
  workspace_id: string;
  key: string;
  title: string;
  status: DeliverableStatus;
  /** YYYY-MM-DD, Nairobi calendar. */
  due_on: string | null;
  done_at: Date | null;
  done_by: string | null;
  note: string | null;
}

export interface Note {
  id: string;
  kind: "note" | "call" | "whatsapp" | "meeting" | "email";
  body: string;
  author: string;
  created_at: Date;
}

export interface PaymentLine {
  id: string;
  workspace_id: string;
  amount: number;
  method: string;
  provider: string;
  status: "pending" | "succeeded" | "failed";
  phone: string | null;
  receipt: string | null;
  failure_reason: string | null;
  recorded_by: string | null;
  created_at: Date;
}
const PAYMENT_COLUMNS = `p.id, p.workspace_id, p.amount, p.method, p.provider, p.status, p.phone, p.receipt, p.failure_reason, p.recorded_by, p.created_at`;

export async function paymentList(opts: { status?: string; from?: string; to?: string } = {}) {
  const d = await db();
  const params: unknown[] = [];
  const where: string[] = [];
  if (opts.status) where.push(`p.status = $${params.push(opts.status)}`);
  if (opts.from) where.push(`p.created_at >= $${params.push(opts.from)}::date`);
  if (opts.to) where.push(`p.created_at < $${params.push(opts.to)}::date + 1`);
  return d.query<PaymentLine & { owner_name: string | null; business_name: string | null; email: string }>(
    `select ${PAYMENT_COLUMNS}, w.owner_name, w.business_name, u.email
       from payments p join workspaces w on w.id = p.workspace_id join users u on u.id = w.owner_id
      ${where.length ? `where ${where.join(" and ")}` : ""}
      order by p.created_at desc limit 2000`,
    params,
  );
}

export async function openDeliverables() {
  await ensureDeliverables();
  const d = await db();
  return d.query<Deliverable & { owner_name: string | null; business_name: string | null }>(
    `select dl.id, dl.workspace_id, dl.key, dl.title, dl.status, to_char(dl.due_on, 'YYYY-MM-DD') as due_on, dl.done_at, dl.done_by, dl.note, dl.sort, w.owner_name, w.business_name from deliverables dl join workspaces w on w.id = dl.workspace_id
      where dl.status in ('todo', 'in_progress') and exists (select 1 from subscriptions ss where ss.workspace_id = dl.workspace_id and ss.current_period_end > now() - interval '${GRACE_DAYS} days')
      order by dl.due_on nulls last, dl.sort`,
  );
}

export interface Overview {
  mrr: number;
  revenueMonth: number;
  revenueLastMonth: number;
  revenueAll: number;
  stages: Record<Stage, number>;
  signupsMonth: number;
  paymentsFailedWeek: number;
  openDeliverables: number;
  overdueDeliverables: number;
  leadsOpen: number;
}

export async function overview(): Promise<Overview> {
  await ensureDeliverables();
  const d = await db();
  const [r] = await d.query<Omit<Overview, "stages" | "mrr"> & { paying: number }>(
    `select
       (select count(*)::int from subscriptions where status = 'active' and current_period_end > now()) as paying,
       (select coalesce(sum(amount), 0)::int from payments where status = 'succeeded' and created_at >= date_trunc('month', now())) as "revenueMonth",
       (select coalesce(sum(amount), 0)::int from payments where status = 'succeeded'
          and created_at >= date_trunc('month', now()) - interval '1 month' and created_at < date_trunc('month', now())) as "revenueLastMonth",
       (select coalesce(sum(amount), 0)::int from payments where status = 'succeeded') as "revenueAll",
       (select count(*)::int from workspaces where created_at >= date_trunc('month', now())) as "signupsMonth",
       (select count(*)::int from payments where status = 'failed' and created_at > now() - interval '7 days') as "paymentsFailedWeek",
       (select count(*)::int from deliverables dl where dl.status in ('todo', 'in_progress') and exists (select 1 from subscriptions ss where ss.workspace_id = dl.workspace_id and ss.current_period_end > now() - interval '${GRACE_DAYS} days')) as "openDeliverables",
       (select count(*)::int from deliverables dl where dl.status in ('todo', 'in_progress') and dl.due_on < current_date and exists (select 1 from subscriptions ss where ss.workspace_id = dl.workspace_id and ss.current_period_end > now() - interval '${GRACE_DAYS} days')) as "overdueDeliverables",
       (select count(*)::int from crm_leads where stage not in ('won', 'lost')) as "leadsOpen"`,
  );
  const stageRows = await d.query<{ stage: Stage; n: number }>(`select stage, count(*)::int as n from (${ACCOUNT_SELECT}) a group by stage`);
  const stages = Object.fromEntries(STAGES.map((s) => [s.id, 0])) as Record<Stage, number>;
  for (const s of stageRows) stages[s.stage] = s.n;
  const { paying, ...rest } = r;
  return { ...rest, stages, mrr: paying * PLAN.monthly };
}

/** The founder's morning list: what needs a person today, most urgent first. */
export interface Todo {
  kind: "deliverable" | "follow_up" | "renewal" | "failed_payment" | "lead" | "unpaid_signup";
  title: string;
  detail: string;
  href: string;
  when: Date | string | null;
}

export async function todos(): Promise<Todo[]> {
  await ensureDeliverables();
  const d = await db();
  const name = `coalesce(nullif(w.business_name, ''), nullif(w.owner_name, ''), u.email)`;
  const [dl, follow, renew, failed, leads, unpaid] = await Promise.all([
    // One row per distributor, however many items are due: the oldest names the work.
    d.query<{ ws: string; who: string; title: string; due_on: string; n: number }>(
      `select distinct on (w.id) w.id as ws, ${name} as who, dl.title, to_char(dl.due_on, 'YYYY-MM-DD') as due_on,
              count(*) over (partition by w.id)::int as n
         from deliverables dl join workspaces w on w.id = dl.workspace_id join users u on u.id = w.owner_id
         join subscriptions s on s.workspace_id = w.id
        where dl.status in ('todo', 'in_progress') and dl.due_on <= current_date
          and s.current_period_end > now() - interval '${GRACE_DAYS} days'
        order by w.id, dl.due_on, dl.sort limit 50`,
    ),
    d.query<{ ws: string; who: string; follow_up_on: string }>(
      `select w.id as ws, ${name} as who, to_char(c.follow_up_on, 'YYYY-MM-DD') as follow_up_on
         from crm_accounts c join workspaces w on w.id = c.workspace_id join users u on u.id = w.owner_id
        where c.follow_up_on <= current_date order by c.follow_up_on limit 50`,
    ),
    d.query<{ ws: string; who: string; end_at: Date; phone: string | null }>(
      `select w.id as ws, ${name} as who, s.current_period_end as end_at, w.whatsapp as phone
         from subscriptions s join workspaces w on w.id = s.workspace_id join users u on u.id = w.owner_id
        where s.status = 'active' and s.current_period_end between now() - interval '${GRACE_DAYS} days' and now() + interval '3 days'
          and not exists (select 1 from payments p where p.workspace_id = w.id and p.status = 'succeeded' and p.created_at > s.current_period_end - interval '10 days')
        order by s.current_period_end limit 50`,
    ),
    d.query<{ ws: string; who: string; reason: string | null; created_at: Date; amount: number }>(
      `select w.id as ws, ${name} as who, p.failure_reason as reason, p.created_at, p.amount
         from payments p join workspaces w on w.id = p.workspace_id join users u on u.id = w.owner_id
        where p.status = 'failed' and p.created_at > now() - interval '3 days'
          and not exists (select 1 from payments q where q.workspace_id = p.workspace_id and q.status = 'succeeded' and q.created_at > p.created_at)
        order by p.created_at desc limit 50`,
    ),
    d.query<{ id: string; name: string; follow_up_on: string | null; stage: string }>(
      `select id, name, to_char(follow_up_on, 'YYYY-MM-DD') as follow_up_on, stage from crm_leads
        where stage not in ('won', 'lost') and (follow_up_on <= current_date or (follow_up_on is null and stage = 'new'))
        order by follow_up_on nulls first limit 50`,
    ),
    d.query<{ ws: string; who: string; created_at: Date }>(
      `select w.id as ws, ${name} as who, w.created_at from workspaces w join users u on u.id = w.owner_id
        left join subscriptions s on s.workspace_id = w.id
        where s.workspace_id is null and w.created_at between now() - interval '14 days' and now() - interval '1 day'
          and not exists (select 1 from crm_notes n where n.workspace_id = w.id)
        order by w.created_at desc limit 50`,
    ),
  ]);
  // De-duplicate distributors that show up for two reasons: the more urgent reason wins.
  const seen = new Set<string>();
  const out: Todo[] = [];
  const add = (key: string | null, t: Todo) => {
    if (key && seen.has(key)) return;
    if (key) seen.add(key);
    out.push(t);
  };
  for (const f of failed)
    add(f.ws, { kind: "failed_payment", title: f.who, detail: `A payment of KES ${f.amount.toLocaleString("en-KE")} failed: ${f.reason ?? "no reason given"}`, href: `/admin/distributors/${f.ws}`, when: f.created_at });
  for (const r of renew)
    add(r.ws, { kind: "renewal", title: r.who, detail: new Date(r.end_at) < new Date() ? "Subscription ended; in grace, page still open" : "Subscription ends within 3 days, no renewal yet", href: `/admin/distributors/${r.ws}`, when: r.end_at });
  for (const x of dl.sort((a, b) => a.due_on.localeCompare(b.due_on)))
    add(`setup:${x.ws}`, {
      kind: "deliverable",
      title: x.who,
      detail: x.n > 1 ? `${x.n} setup items due, starting with: ${x.title}` : x.title,
      href: `/admin/distributors/${x.ws}#setup`,
      when: x.due_on,
    });
  for (const f of follow) add(f.ws, { kind: "follow_up", title: f.who, detail: "Follow-up due", href: `/admin/distributors/${f.ws}`, when: f.follow_up_on });
  for (const u of unpaid) add(u.ws, { kind: "unpaid_signup", title: u.who, detail: "Signed up but hasn't paid; worth a call", href: `/admin/distributors/${u.ws}`, when: u.created_at });
  for (const l of leads)
    add(`lead:${l.id}`, { kind: "lead", title: l.name, detail: l.stage === "new" && !l.follow_up_on ? "New lead, not contacted yet" : "Lead follow-up due", href: `/admin/leads/${l.id}`, when: l.follow_up_on });
  return out;
}

export const LEAD_STAGES = [
  { id: "new", label: "New" },
  { id: "contacted", label: "Contacted" },
  { id: "demo", label: "Demo given" },
  { id: "won", label: "Signed up" },
  { id: "lost", label: "Not now" },
] as const;
export type LeadStage = (typeof LEAD_STAGES)[number]["id"];

export interface Lead {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  business: string | null;
  location: string | null;
  source: string | null;
  stage: LeadStage;
  follow_up_on: string | null;
  workspace_id: string | null;
  created_at: Date;
  updated_at: Date;
}

const LEAD_SELECT = `select id, name, phone, email, business, location, source, stage, to_char(follow_up_on, 'YYYY-MM-DD') as follow_up_on, workspace_id, created_at, updated_at from crm_leads`;

export async function leads(stage?: string) {
  const d = await db();
  return d.query<Lead>(`${LEAD_SELECT} ${stage ? "where stage = $1" : ""} order by follow_up_on nulls first, created_at desc limit 1000`, stage ? [stage] : []);
}

export async function lead(id: string) {
  const d = await db();
  const [l] = await d.query<Lead>(`${LEAD_SELECT} where id = $1`, [id]);
  if (!l) return null;
  const notes = await d.query<Note>(`select * from crm_notes where lead_id = $1 order by created_at desc limit 200`, [id]);
  return { ...l, notes };
}
