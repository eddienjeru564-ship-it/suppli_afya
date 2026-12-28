/**
 * Database schema, as ordered migrations. Never edit a migration that has
 * shipped; add a new one.
 *
 * Money is stored as whole Kenyan shillings (integers).
 *
 * Every new table needs `alter table … enable row level security` in its migration (see
 * version 4; a test checks). The app connects as the tables' owner, so RLS never limits it.
 */
export const MIGRATIONS: { version: number; sql: string }[] = [
  {
    version: 1,
    sql: `
create table users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  password_hash text not null,
  created_at timestamptz not null default now()
);

create table sessions (
  token_hash text primary key,
  user_id uuid not null references users(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index sessions_user_idx on sessions(user_id);

-- One workspace per distributor. Onboarding answers live here because the
-- portal and the public health check both read them.
create table workspaces (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references users(id) on delete cascade,
  plan text not null,
  slug text unique,
  owner_name text,
  business_name text,
  location text,
  business_type text,
  whatsapp text,
  channels jsonb not null default '[]',
  goals jsonb not null default '[]',
  onboarding_step int not null default 0,
  onboarded_at timestamptz,
  community_dismissed_at timestamptz,
  created_at timestamptz not null default now()
);

-- Current subscription state for a workspace (one row, updated on renewals and plan changes).
create table subscriptions (
  workspace_id uuid primary key references workspaces(id) on delete cascade,
  plan text not null,
  status text not null default 'pending',
  current_period_start timestamptz,
  current_period_end timestamptz,
  updated_at timestamptz not null default now()
);

-- Every attempt to pay, successful or not. Failed attempts stay so they can be retried and audited.
create table payments (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  plan text not null,
  amount int not null,
  currency text not null default 'KES',
  method text not null,
  provider text not null,
  status text not null default 'pending',
  phone text,
  provider_ref text,
  receipt text,
  failure_reason text,
  raw jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index payments_workspace_idx on payments(workspace_id, created_at desc);
create index payments_provider_ref_idx on payments(provider_ref);

-- People who completed the health check through the distributor's link and chose to send it.
create table prospects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  ref text not null,
  name text not null,
  phone text,
  age int,
  sex text,
  goals jsonb not null default '[]',
  products jsonb not null default '[]',
  flags jsonb not null default '[]',
  preference text,
  status text not null default 'new',
  result jsonb,
  answers jsonb,
  customer_id uuid,
  contacted_at timestamptz,
  created_at timestamptz not null default now(),
  unique (workspace_id, ref)
);
create index prospects_workspace_idx on prospects(workspace_id, created_at desc);

create table customers (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  name text not null,
  phone text,
  notes text,
  source text not null default 'manual',
  prospect_id uuid,
  created_at timestamptz not null default now()
);
create index customers_workspace_idx on customers(workspace_id, created_at desc);

create table orders (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  customer_id uuid not null references customers(id) on delete cascade,
  items jsonb not null,
  total int not null,
  status text not null default 'unpaid',
  payment_method text,
  payment_ref text,
  paid_at timestamptz,
  delivered_at timestamptz,
  reorder_due_at timestamptz,
  created_at timestamptz not null default now()
);
create index orders_workspace_idx on orders(workspace_id, created_at desc);
create index orders_customer_idx on orders(customer_id);

-- A customer's story: notes, messages sent, orders, payments. task_key marks a Today item as done.
create table interactions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  customer_id uuid,
  prospect_id uuid,
  kind text not null,
  body text,
  task_key text,
  created_at timestamptz not null default now()
);
create index interactions_workspace_idx on interactions(workspace_id, created_at desc);
create index interactions_task_idx on interactions(workspace_id, task_key);
`,
  },
  {
    version: 2,
    sql: `
-- Phones and computers that asked for the morning reminder. One row per device.
create table push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now(),
  last_sent_at timestamptz
);
create index push_subscriptions_workspace_idx on push_subscriptions(workspace_id);
`,
  },
  {
    version: 3,
    sql: `
-- Orders customers place on a distributor's storefront, filed alongside those recorded in the portal.
alter table orders add column source text not null default 'portal';
alter table orders add column ref text;
alter table orders add column customer_note text;
alter table orders add column delivery jsonb;
create unique index orders_workspace_ref_idx on orders(workspace_id, ref) where ref is not null;
`,
  },
  {
    version: 4,
    sql: `
-- Supabase publishes the public schema through its Data API, whose anon key is public by design.
-- The app never uses that API: it connects as its own database user, which owns these tables.
-- So every table gets row level security with no policies (the API sees no rows), and the API's
-- roles lose any grants. Outside Supabase those roles don't exist and only RLS is switched on.
do $$
declare t text;
begin
  for t in
    select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('r', 'p') and pg_get_userbyid(c.relowner) = current_user
  loop
    execute format('alter table public.%I enable row level security', t);
  end loop;

  if exists (select 1 from pg_roles where rolname = 'anon') and exists (select 1 from pg_roles where rolname = 'authenticated') then
    revoke all on all tables in schema public from anon, authenticated;
    revoke all on all sequences in schema public from anon, authenticated;
    alter default privileges in schema public revoke all on tables from anon, authenticated;
    alter default privileges in schema public revoke all on sequences from anon, authenticated;
    alter default privileges in schema public revoke all on functions from anon, authenticated;
  end if;
end $$;
`,
  },
  {
    version: 5,
    sql: `
-- Password reset links. Only a hash of the token is kept; a link works once, for an hour.
create table password_resets (
  token_hash text primary key,
  user_id uuid not null references users(id) on delete cascade,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index password_resets_user_idx on password_resets(user_id, created_at desc);

-- Emails sent once per event (a welcome, a receipt, a renewal reminder for one period), so a
-- retried webhook or a second run of the morning job never sends the same email twice.
create table email_log (
  kind text not null,
  ref text not null,
  user_id uuid references users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (kind, ref)
);

alter table password_resets enable row level security;
alter table email_log enable row level security;
`,
  },
  {
    version: 6,
    sql: `
-- Reminder texts to a distributor's customers, sent in the distributor's name by the morning job.
-- On by default; each kind can be switched off in Settings.
alter table workspaces add column sms_reorder boolean not null default true;
alter table workspaces add column sms_payment boolean not null default true;

-- A customer can stop the texts from the link in each one (source 'customer'), or the distributor
-- can stop them for one customer (source 'distributor'). The token is the short code in that link.
alter table customers add column sms_token text unique;
alter table customers add column sms_opt_out_at timestamptz;
alter table customers add column sms_opt_out_source text;

-- Every text, once per reminder: (kind, ref) is the reminder (a reorder or payment for one order),
-- so a second run of the morning job never sends it twice.
create table sms_log (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  customer_id uuid references customers(id) on delete set null,
  kind text not null,
  ref text not null,
  phone text not null,
  body text not null,
  status text not null default 'pending',
  provider_id text,
  cost text,
  error text,
  created_at timestamptz not null default now(),
  unique (kind, ref)
);
create index sms_log_workspace_idx on sms_log(workspace_id, created_at desc);

alter table sms_log enable row level security;
`,
  },
  {
    version: 7,
    sql: `
-- One-off events the server records so they happen once, e.g. telling search engines about a
-- new version of the site (kind 'indexnow', ref = the deployed commit).
create table site_events (
  kind text not null,
  ref text not null,
  detail text,
  created_at timestamptz not null default now(),
  primary key (kind, ref)
);
alter table site_events enable row level security;
`,
  },
  {
    version: 8,
    sql: `
-- A customer's history (their page, texts sent, "has anyone been in touch lately?" on Today)
-- is read by customer, newest first.
create index if not exists interactions_customer_idx on interactions(customer_id, created_at desc);
`,
  },
  {
    version: 9,
    sql: `
-- The company dashboard (/admin). Staff sign in with a one-time link to an email on ADMIN_EMAILS;
-- their sessions are kept apart from distributors'.
create table admin_links (
  token_hash text primary key,
  email text not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create table admin_sessions (
  token_hash text primary key,
  email text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

-- The company's own sales pipeline: people who might become distributors.
create table crm_leads (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text,
  email text,
  business text,
  location text,
  source text,
  stage text not null default 'new',
  follow_up_on date,
  workspace_id uuid references workspaces(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index crm_leads_stage_idx on crm_leads(stage, follow_up_on);

-- What the company knows about each distributor account, beyond what they entered themselves.
create table crm_accounts (
  workspace_id uuid primary key references workspaces(id) on delete cascade,
  follow_up_on date,
  tags jsonb not null default '[]',
  owner text,
  updated_at timestamptz not null default now()
);

-- Calls, WhatsApps, meetings and notes, on a distributor or a lead.
create table crm_notes (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid references workspaces(id) on delete cascade,
  lead_id uuid references crm_leads(id) on delete cascade,
  kind text not null default 'note',
  body text not null,
  author text not null,
  created_at timestamptz not null default now()
);
create index crm_notes_workspace_idx on crm_notes(workspace_id, created_at desc);
create index crm_notes_lead_idx on crm_notes(lead_id, created_at desc);

-- What the setup fee pays for, per distributor: each item with a due date and who did it.
create table deliverables (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  key text not null,
  title text not null,
  status text not null default 'todo',
  due_on date,
  done_at timestamptz,
  done_by text,
  note text,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  unique (workspace_id, key)
);
create index deliverables_open_idx on deliverables(status, due_on);

-- Payments recorded by hand (cash, or M-Pesa sent straight to the till) say who recorded them.
alter table payments add column if not exists recorded_by text;

alter table admin_links enable row level security;
alter table admin_sessions enable row level security;
alter table crm_leads enable row level security;
alter table crm_accounts enable row level security;
alter table crm_notes enable row level security;
alter table deliverables enable row level security;
`,
  },
  {
    version: 10,
    sql: `
-- Failed sign-ins and other sensitive requests, kept a day, so guessing passwords or flooding
-- sign-up and reset forms is slowed down (src/server/throttle.ts). "key" is an email or an IP.
create table auth_attempts (
  id bigserial primary key,
  kind text not null,
  key text not null,
  created_at timestamptz not null default now()
);
create index auth_attempts_lookup_idx on auth_attempts(kind, key, created_at desc);
alter table auth_attempts enable row level security;
`,
  },
  {
    version: 11,
    sql: `
-- Each distributor's designed business card, front and back, uploaded by the team from
-- /admin and downloaded by the distributor in Settings. Kept here because cards are small
-- (a few MB at most) and the site has no other file storage.
create table card_designs (
  workspace_id uuid not null references workspaces(id) on delete cascade,
  side text not null check (side in ('front', 'back')),
  content bytea not null,
  content_type text not null,
  bytes int not null,
  updated_at timestamptz not null default now(),
  updated_by text,
  primary key (workspace_id, side)
);
alter table card_designs enable row level security;
`,
  },
  {
    version: 12,
    sql: `
-- When the distributor closed the one-time welcome that explains the app's tabs.
-- Null means it shows on Today; "Show me around again" in Settings sets it back to null.
alter table workspaces add column welcomed_at timestamptz;
`,
  },
  {
    version: 13,
    sql: `
-- "Remind me later" on Today: the order stays off the list, and its reminder text waits, until then.
alter table orders add column remind_after timestamptz;
`,
  },
];
