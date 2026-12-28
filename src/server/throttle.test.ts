import { beforeAll, describe, expect, it, vi } from "vitest";

// Sign-in limits, through the real form actions, on an in-memory database.
process.env.PGLITE_DIR = "memory://";
delete process.env.DATABASE_URL;

const jar = new Map<string, string>();
let ip = "203.0.113.1";
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (k: string) => (jar.has(k) ? { name: k, value: jar.get(k)! } : undefined),
    set: (k: string, v: string) => void jar.set(k, v),
    delete: (k: string) => void jar.delete(k),
  }),
  headers: async () => new Headers({ "x-vercel-forwarded-for": ip }),
}));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`redirect:${to}`);
  },
}));
vi.mock("react", async (orig) => ({ ...(await orig<typeof import("react")>()), cache: <T,>(f: T) => f }));

let actions: typeof import("@/app/start/actions");
let auth: typeof import("./auth");
let d: Awaited<ReturnType<typeof import("./db").db>>;

beforeAll(async () => {
  d = await (await import("./db")).db();
  actions = await import("@/app/start/actions");
  auth = await import("./auth");
});

const form = (o: Record<string, string>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(o)) fd.set(k, v);
  return fd;
};
async function user(email: string, password: string) {
  await d.query(`insert into users (email, password_hash) values ($1, $2)`, [email, await auth.hashPassword(password)]);
}
const logIn = (email: string, password: string) => actions.logIn({}, form({ email, password })).catch((e: Error) => ({ redirected: e.message }));

describe("sign-in limits", () => {
  it("locks an email after 8 wrong passwords, even with the right one", async () => {
    await user("guess@example.com", "right-password");
    ip = "203.0.113.10";
    for (let i = 0; i < 8; i++) expect(await logIn("guess@example.com", `wrong-${i}`)).toMatchObject({ error: expect.stringContaining("don't match") });
    expect(await logIn("guess@example.com", "right-password")).toMatchObject({ error: expect.stringContaining("Too many tries") });
  });

  it("leaves other accounts alone", async () => {
    await user("other@example.com", "other-password");
    ip = "203.0.113.11";
    expect(await logIn("other@example.com", "other-password")).toMatchObject({ redirected: expect.stringContaining("redirect:") });
  });

  it("clears an email's mistakes after a good sign-in", async () => {
    await user("typo@example.com", "typo-password");
    ip = "203.0.113.12";
    for (let i = 0; i < 7; i++) await logIn("typo@example.com", "nope");
    expect(await logIn("typo@example.com", "typo-password")).toMatchObject({ redirected: expect.any(String) });
    for (let i = 0; i < 7; i++) await logIn("typo@example.com", "nope");
    expect(await logIn("typo@example.com", "typo-password")).toMatchObject({ redirected: expect.any(String) });
  });

  it("answers an unknown email the same way as a wrong password", async () => {
    ip = "203.0.113.13";
    expect(await logIn("nobody@example.com", "whatever")).toEqual({ error: "That email and password don't match. Try again.", fields: { email: "nobody@example.com" } });
  });

  it("stops one connection opening many accounts", async () => {
    ip = "203.0.113.14";
    const results = [];
    for (let i = 0; i < 9; i++)
      results.push(await actions.createAccount({}, form({ email: `flood${i}@example.com`, password: "long-enough" })).catch((e: Error) => ({ redirected: e.message })));
    expect(results.slice(0, 8).every((r) => "redirected" in r)).toBe(true);
    expect(results[8]).toMatchObject({ error: expect.stringContaining("Too many new accounts") });
  });

  it("never stores an email or IP in the clear", async () => {
    const rows = await d.query<{ key: string }>(`select key from auth_attempts`);
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((r) => /^[0-9a-f]{40}$/.test(r.key))).toBe(true);
  });
});
