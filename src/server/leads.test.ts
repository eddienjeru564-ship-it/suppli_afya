import { beforeAll, describe, expect, it } from "vitest";

process.env.PGLITE_DIR = "memory://";
delete process.env.DATABASE_URL;

type Db = Awaited<ReturnType<typeof import("./db").db>>;
let d: Db;
let route: typeof import("@/app/api/leads/route");

beforeAll(async () => {
  d = await (await import("./db")).db();
  route = await import("@/app/api/leads/route");
});

let n = 0;
async function distributor() {
  const [u] = await d.query<{ id: string }>(`insert into users (email, password_hash) values ($1, 'x') returning id`, [`lead${++n}@example.com`]);
  const [w] = await d.query<{ id: string; slug: string }>(
    `insert into workspaces (owner_id, plan, owner_name, slug, onboarded_at) values ($1, 'suppli', 'Grace Wambui', $2, now()) returning id, slug`,
    [u.id, `grace-${n}`],
  );
  await d.query(
    `insert into subscriptions (workspace_id, plan, status, current_period_start, current_period_end) values ($1, 'suppli', 'active', now(), now() + interval '20 days')`,
    [w.id],
  );
  return w;
}

const answers = { first_name: "Achieng", sex: "female", age: 41, goals: ["joints"] };
// Each call gives a new reference in the check's format (SA- and four of these characters).
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
let refs = 0;
const ref = () => {
  let x = ++refs;
  let s = "";
  for (let i = 0; i < 4; i++, x = Math.floor(x / 32)) s += ALPHABET[x % 32];
  return `SA-${s}`;
};

const post = (body: unknown) =>
  route.POST(new Request("http://app.test/api/leads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }));

describe("health check leads", () => {
  it("keeps health answers only when the customer ticks the box to share them", async () => {
    const w = await distributor();
    const health = { ...answers, joint_issues: ["pain"], pregnancy: "none", conditions: ["diabetes"], medications: ["arvs"], restrictions: ["shellfish"] };
    const stored = async (extra: object) => {
      const r = ref();
      expect((await post({ slug: w.slug, ref: r, answers: health, ...extra })).status).toBe(200);
      const [p] = await d.query<{ flags: string[]; answers: object; products: string[]; result: object }>(
        `select flags, answers, products, result from prospects where workspace_id = $1 and ref = $2`,
        [w.id, r],
      );
      return p;
    };
    // An old page that still sends everything, and anything that isn't a clear yes.
    for (const extra of [{}, { shareHealth: false }, { shareHealth: "yes" }]) {
      const p = await stored(extra);
      expect(p.flags).toEqual(["Check with a pharmacist or doctor before ordering"]);
      expect(p.answers).not.toHaveProperty("medications");
      const { core, addons, ...rest } = p.result as { core: { reasons: string[] }[]; addons: { reasons: string[] }[] };
      expect(JSON.stringify(rest)).not.toMatch(/ARV|diabet|shellfish/i);
      expect([...core, ...addons].flatMap((c) => c.reasons)).toEqual([]);
    }
    const p = await stored({ shareHealth: true });
    expect(p.flags).toContain("Takes ARVs");
    expect(p.answers).toHaveProperty("medications");
  });

  it("files the plan the phone worked out when health answers stay on it", async () => {
    const w = await distributor();
    const r = ref();
    const plan = { status: "review", core: ["probio3"], addons: [] };
    expect((await post({ slug: w.slug, ref: r, answers, shareHealth: false, plan })).status).toBe(200);
    const [p] = await d.query<{ products: string[]; flags: string[] }>(`select products, flags from prospects where workspace_id = $1 and ref = $2`, [w.id, r]);
    expect(p).toMatchObject({ products: ["probio3"], flags: ["Check with a pharmacist or doctor before ordering"] });
    expect((await post({ slug: w.slug, ref: ref(), answers, plan: { ...plan, core: ["ez-xlim"] } })).status).toBe(400);
  });

  it("files the prospect with only the answers the check asked for", async () => {
    const w = await distributor();
    const r = ref();
    const res = await post({ slug: w.slug, ref: r, phone: "0722 111 222", answers: { ...answers, injected: "<script>", age: 1e12 } });
    expect(await res.json()).toEqual({ ok: true, stored: true });
    const [p] = await d.query<{ name: string; phone: string; age: number | null; answers: Record<string, unknown> }>(
      `select name, phone, age, answers from prospects where workspace_id = $1 and ref = $2`,
      [w.id, r],
    );
    expect(p).toMatchObject({ name: "Achieng", phone: "254722111222", age: null });
    expect(p.answers).not.toHaveProperty("injected");
    expect(p.answers.first_name).toBe("Achieng");
  });

  it("turns away requests that aren't a health check", async () => {
    const w = await distributor();
    expect((await post({ slug: w.slug, ref: ref(), answers: [answers] })).status).toBe(400);
    expect((await post({ slug: w.slug, ref: "nope", answers })).status).toBe(400);
    expect((await post({ slug: w.slug, ref: ref(), answers: { ...answers, first_name: "x".repeat(30_000) } })).status).toBe(413);
    // A phone that isn't text is ignored rather than breaking the request.
    expect((await post({ slug: w.slug, ref: ref(), answers, phone: { n: 1 } })).status).toBe(200);
  });

  it("stops one workspace being flooded", async () => {
    const w = await distributor();
    await d.query(
      `insert into prospects (workspace_id, ref, name) select $1, 'SA-' || lpad(g::text, 4, '0'), 'x' from generate_series(1, 300) g`,
      [w.id],
    );
    expect((await post({ slug: w.slug, ref: ref(), answers })).status).toBe(429);
  });
});
