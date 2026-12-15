import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

// The dashboard's sign-in and data, on an in-memory database, with a fake cookie jar.
process.env.PGLITE_DIR = "memory://";
process.env.ADMIN_EMAILS = "Founder@SuppliAfya.co.ke, ops@suppliafya.co.ke";
delete process.env.DATABASE_URL;

const jar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (k: string) => (jar.has(k) ? { name: k, value: jar.get(k)! } : undefined),
    set: (k: string, v: string) => void jar.set(k, v),
    delete: (k: string) => void jar.delete(k),
  }),
}));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`redirect:${to}`);
  },
}));
// React's per-request cache isn't available outside a request; a pass-through is enough here.
vi.mock("react", async (orig) => ({ ...(await orig<typeof import("react")>()), cache: <T,>(f: T) => f }));

type Db = Awaited<ReturnType<typeof import("./db").db>>;
let d: Db;
let auth: typeof import("./admin/auth");
let data: typeof import("./admin/data");
let payments: typeof import("./payments");

beforeAll(async () => {
  d = await (await import("./db")).db();
  auth = await import("./admin/auth");
  data = await import("./admin/data");
  payments = await import("./payments");
});
beforeEach(() => jar.clear());

let n = 0;
async function workspace(o: { name?: string; onboarded?: boolean } = {}) {
  const [u] = await d.query<{ id: string }>(`insert into users (email, password_hash) values ($1, 'x') returning id`, [`ad${++n}@example.com`]);
  const [w] = await d.query<{ id: string }>(
    `insert into workspaces (owner_id, plan, owner_name, business_name, onboarded_at) values ($1, 'suppli', $2, $3, $4) returning id`,
    [u.id, o.name ?? `Owner ${n}`, `Shop ${n}`, o.onboarded ? new Date() : null],
  );
  return w.id;
}
async function pay(ws: string, daysAgo = 0) {
  const [p] = await d.query<{ id: string }>(
    `insert into payments (workspace_id, plan, amount, method, provider, created_at) values ($1, 'suppli', 6500, 'mpesa', 'test', now() - make_interval(days => $2)) returning id`,
    [ws, daysAgo],
  );
  await payments.markSucceeded(p.id, "TEST123", { confirmed: true });
}
const stageOf = async (ws: string) => (await data.accounts()).find((a) => a.id === ws)!.stage;

describe("staff sign-in", () => {
  it("only sends links to emails on the list, whatever their case", async () => {
    expect(await auth.createAdminLink("someone@example.com")).toBeNull();
    expect(await auth.createAdminLink(" founder@suppliafya.co.ke ")).toBeTruthy();
  });

  it("opens a session with a link, once", async () => {
    const token = (await auth.createAdminLink("ops@suppliafya.co.ke"))!;
    expect(await auth.redeemAdminLink(token)).toBe(true);
    expect(await auth.getAdmin()).toEqual({ email: "ops@suppliafya.co.ke" });
    jar.clear();
    expect(await auth.redeemAdminLink(token)).toBe(false);
    expect(await auth.getAdmin()).toBeNull();
  });

  it("refuses an expired link", async () => {
    const token = (await auth.createAdminLink("ops@suppliafya.co.ke"))!;
    await d.query(`update admin_links set expires_at = now() - interval '1 minute' where used_at is null`);
    expect(await auth.redeemAdminLink(token)).toBe(false);
  });

  it("locks out an email as soon as it's taken off the list", async () => {
    const token = (await auth.createAdminLink("ops@suppliafya.co.ke"))!;
    await auth.redeemAdminLink(token);
    expect(await auth.getAdmin()).not.toBeNull();
    const { env } = await import("./env");
    env.adminEmails.splice(env.adminEmails.indexOf("ops@suppliafya.co.ke"), 1);
    expect(await auth.getAdmin()).toBeNull();
    env.adminEmails.push("ops@suppliafya.co.ke");
  });

  it("doesn't let a distributor's session into the dashboard", async () => {
    jar.set("sa_session", "a-distributor-session");
    await expect(auth.requireAdmin()).rejects.toThrow("redirect:/admin/login");
  });

  it("limits how many links one address can ask for", async () => {
    const e = "founder@suppliafya.co.ke";
    await d.query(`delete from admin_links where email = $1`, [e]);
    for (let i = 0; i < 5; i++) expect(await auth.createAdminLink(e)).toBeTruthy();
    expect(await auth.createAdminLink(e)).toBeNull();
  });
});

describe("company data", () => {
  it("moves an account through its stages as things become true", async () => {
    const ws = await workspace();
    expect(await stageOf(ws)).toBe("signed_up");
    await pay(ws);
    expect(await stageOf(ws)).toBe("setting_up");
    await d.query(`update workspaces set onboarded_at = now() where id = $1`, [ws]);
    await d.query(`update deliverables set status = 'done' where workspace_id = $1`, [ws]);
    expect(await stageOf(ws)).toBe("live");
    await d.query(`update subscriptions set current_period_end = now() + interval '2 days' where workspace_id = $1`, [ws]);
    expect(await stageOf(ws)).toBe("renewing");
    await d.query(`update subscriptions set current_period_end = now() - interval '10 days' where workspace_id = $1`, [ws]);
    expect(await stageOf(ws)).toBe("lapsed");
  });

  it("starts the setup checklist on the first payment, once, due from that day", async () => {
    const ws = await workspace();
    await pay(ws);
    await data.ensureDeliverables();
    await data.ensureDeliverables();
    const first = await d.query<{ due: string }>(`select to_char(due_on, 'YYYY-MM-DD') as due from deliverables where workspace_id = $1 and key = 'kickoff_call'`, [ws]);
    const tomorrow = new Date(Date.now() + 86400_000).toLocaleDateString("en-CA", { timeZone: "Africa/Nairobi" });
    expect(first[0].due).toBe(tomorrow);
  });

  it("gives an account that paid before the checklist existed due dates from today, not overdue ones", async () => {
    const ws = await workspace();
    const [p] = await d.query<{ id: string }>(
      `insert into payments (workspace_id, plan, amount, method, provider, status, created_at) values ($1, 'suppli', 6500, 'mpesa', 'test', 'succeeded', now() - interval '60 days') returning id`,
      [ws],
    );
    expect(p.id).toBeTruthy();
    await data.ensureDeliverables(ws);
    const rows = await d.query<{ key: string; due: string }>(
      `select key, to_char(due_on, 'YYYY-MM-DD') as due from deliverables where workspace_id = $1 order by sort`,
      [ws],
    );
    expect(rows.map((r) => r.key)).toEqual(data.DELIVERABLES.map((x) => x.key));
    const a = (await data.accounts()).find((x) => x.id === ws)!;
    expect(a.overdue_deliverables).toBe(0);
    expect(a.open_deliverables).toBe(data.DELIVERABLES.length);
  });

  it("counts monthly recurring revenue from active subscriptions", async () => {
    const before = (await data.overview()).mrr;
    await pay(await workspace());
    expect((await data.overview()).mrr - before).toBe(2500);
  });

  it("puts a failed payment at the top of today's list, once per distributor", async () => {
    const ws = await workspace({ name: "Amina" });
    await d.query(`insert into payments (workspace_id, plan, amount, method, provider, status, failure_reason) values ($1, 'suppli', 6500, 'mpesa', 'mpesa', 'failed', 'The M-Pesa prompt was cancelled.')`, [ws]);
    await d.query(`insert into crm_accounts (workspace_id, follow_up_on) values ($1, current_date)`, [ws]);
    const list = await data.todos();
    const mine = list.filter((t) => t.href.includes(ws));
    expect(mine.map((t) => t.kind)).toEqual(["failed_payment"]);
    expect(list[0].kind).toBe("failed_payment");
  });

  it("lists overdue setup work once per distributor, not once per item", async () => {
    const ws = await workspace({ name: "Wanjiku" });
    await pay(ws);
    await d.query(`update deliverables set due_on = current_date - 2 where workspace_id = $1`, [ws]);
    const rows = (await data.todos()).filter((t) => t.kind === "deliverable" && t.href.includes(ws));
    expect(rows).toHaveLength(1);
    expect(rows[0].detail).toMatch(new RegExp(`^${data.DELIVERABLES.length} setup items due`));
  });

  it("searches accounts by name, email and phone", async () => {
    const ws = await workspace({ name: "Wairimu Njoroge" });
    await d.query(`update workspaces set whatsapp = '254733111222' where id = $1`, [ws]);
    expect((await data.accounts({ q: "wairimu" })).map((a) => a.id)).toContain(ws);
    expect((await data.accounts({ q: "733111" })).map((a) => a.id)).toContain(ws);
    expect((await data.accounts({ q: "nobody-like-this" })).length).toBe(0);
  });
});
