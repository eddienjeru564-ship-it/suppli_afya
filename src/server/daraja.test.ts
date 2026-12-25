import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { PaymentRow } from "./payments";
import { FOUNDING } from "@/config/plans";

// Live-mode Daraja against a fake Safaricom API, on an in-memory database.
process.env.PGLITE_DIR = "memory://";
process.env.MPESA_ENV = "production";
process.env.MPESA_CONSUMER_KEY = "key";
process.env.MPESA_CONSUMER_SECRET = "secret";
process.env.MPESA_SHORTCODE = "600123";
process.env.MPESA_PASSKEY = "pass";
process.env.NEXT_PUBLIC_SITE_URL = "https://suppliafya.test";
delete process.env.DATABASE_URL;
delete process.env.MPESA_CALLBACK_TOKEN;
delete process.env.MPESA_TRANSACTION_TYPE;
delete process.env.MPESA_TILL_NUMBER;

type Db = Awaited<ReturnType<typeof import("./db").db>>;
let d: Db;
let payments: typeof import("./payments");
let daraja: typeof import("./payments/daraja");
let callback: typeof import("@/app/api/payments/stk/callback/route");

/** What the fake status query says about a CheckoutRequestID. */
let queryFor: Record<string, Record<string, unknown>> = {};
let ids = 0;
let tokens = 0;
const sent: { url: string; body: Record<string, unknown> | null; auth: string | null }[] = [];

beforeAll(async () => {
  vi.stubGlobal("fetch", async (input: string, init?: RequestInit) => {
    const url = String(input);
    const headers = new Headers(init?.headers);
    sent.push({ url, body: init?.body ? JSON.parse(String(init.body)) : null, auth: headers.get("Authorization") });
    if (url.includes("/oauth/v1/generate")) {
      tokens++;
      return Response.json({ access_token: "tok", expires_in: "3599" });
    }
    if (url.endsWith("/mpesa/stkpush/v1/processrequest")) {
      const id = `ws_CO_${++ids}`;
      return Response.json({ MerchantRequestID: `m-${ids}`, CheckoutRequestID: id, ResponseCode: "0", ResponseDescription: "Success. Request accepted for processing" });
    }
    if (url.endsWith("/mpesa/stkpushquery/v1/query")) {
      const id = String(JSON.parse(String(init!.body)).CheckoutRequestID);
      return queryFor[id]
        ? Response.json(queryFor[id])
        : Response.json({ requestId: "r", errorCode: "500.001.1001", errorMessage: "The transaction is being processed" }, { status: 500 });
    }
    return new Response("not found", { status: 404 });
  });
  d = await (await import("./db")).db();
  payments = await import("./payments");
  daraja = await import("./payments/daraja");
  callback = await import("@/app/api/payments/stk/callback/route");
});

afterEach(() => {
  queryFor = {};
  sent.length = 0;
});

let n = 0;
async function workspace() {
  const [u] = await d.query<{ id: string }>(`insert into users (email, password_hash) values ($1, 'x') returning id`, [`dj${++n}@example.com`]);
  const [w] = await d.query<{ id: string }>(`insert into workspaces (owner_id, plan) values ($1, 'suppli') returning id`, [u.id]);
  return w.id;
}

async function push(wsId: string) {
  const r = await payments.startPayment({ workspaceId: wsId, email: "a@b.c", method: "mpesa", phone: "+254 712 345 678", customerName: "Jane Wanjiku" });
  if (!r.ok) throw new Error(r.error);
  return (await payments.getPayment(r.paymentId))!;
}

const post = (body: unknown, token = daraja.callbackToken()) =>
  callback.POST(
    new Request(`https://suppliafya.test/api/payments/stk/callback?token=${token}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  );

const callbackBody = (p: PaymentRow, o: { code?: number; desc?: string; amount?: number; receipt?: string | null } = {}) => ({
  Body: {
    stkCallback: {
      MerchantRequestID: "m-1",
      CheckoutRequestID: p.provider_ref,
      ResultCode: o.code ?? 0,
      ResultDesc: o.desc ?? "The service request is processed successfully.",
      ...((o.code ?? 0) === 0
        ? {
            CallbackMetadata: {
              Item: [
                { Name: "Amount", Value: o.amount ?? p.amount },
                ...(o.receipt === null ? [] : [{ Name: "MpesaReceiptNumber", Value: o.receipt ?? "SIJ7K2L9QX" }]),
                { Name: "TransactionDate", Value: 20261215103045 },
                { Name: "PhoneNumber", Value: 254712345678 },
              ],
            },
          }
        : {}),
    },
  },
});

const paid = { ResponseCode: "0", ResultCode: "0", ResultDesc: "The service request is processed successfully." };

const subscription = async (wsId: string) =>
  (await d.query<{ status: string }>(`select status from subscriptions where workspace_id = $1`, [wsId]))[0];

describe("Daraja STK Push", () => {
  it("is live once the key, secret, shortcode and passkey are set", () => {
    expect(payments.methodModes().mpesa).toBe("live");
  });

  it("sends the prompt to Safaricom with the right password, amount and a secret callback URL", async () => {
    const p = await push(await workspace());
    const req = sent.find((s) => s.url.endsWith("/processrequest"))!;
    expect(req.url).toBe("https://api.safaricom.co.ke/mpesa/stkpush/v1/processrequest");
    expect(req.auth).toBe("Bearer tok");
    const ts = String(req.body!.Timestamp);
    expect(ts).toMatch(/^\d{14}$/);
    expect(req.body).toMatchObject({
      BusinessShortCode: "600123",
      Password: Buffer.from(`600123pass${ts}`).toString("base64"),
      TransactionType: "CustomerPayBillOnline",
      Amount: FOUNDING.setupFee, // a founding spot: the database is new
      PartyA: "254712345678",
      PartyB: "600123",
      PhoneNumber: "254712345678",
      AccountReference: "SuppliAfya",
    });
    expect(String(req.body!.TransactionDesc).length).toBeLessThanOrEqual(13);
    const url = String(req.body!.CallBackURL);
    expect(url).toBe(`https://suppliafya.test/api/payments/stk/callback?token=${daraja.callbackToken()}`);
    // Daraja refuses callback URLs that name M-Pesa or Safaricom.
    expect(url.toLowerCase()).not.toMatch(/mpesa|safaricom/);
    expect(p).toMatchObject({ provider: "mpesa", status: "pending", provider_ref: expect.stringMatching(/^ws_CO_/) });
  });

  it("reuses the access token instead of asking for a new one each time", async () => {
    const before = tokens;
    await push(await workspace());
    await push(await workspace());
    expect(tokens - before).toBeLessThanOrEqual(1);
  });

  it("times the password in Nairobi, three hours ahead of UTC", () => {
    expect(daraja.timestamp(new Date("2026-12-15T21:30:05Z"))).toBe("20261216003005");
  });

  it("activates the plan when Safaricom confirms, and only once", async () => {
    const ws = await workspace();
    const p = await push(ws);
    queryFor[p.provider_ref!] = paid;
    const res = await post(callbackBody(p));
    expect(await res.json()).toEqual({ ResultCode: 0, ResultDesc: "Accepted" });
    expect(await payments.getPayment(p.id)).toMatchObject({ status: "succeeded", receipt: "SIJ7K2L9QX" });
    expect(await subscription(ws)).toMatchObject({ status: "active" });

    await post(callbackBody(p));
    const [{ n }] = await d.query<{ n: number }>(`select count(*)::int as n from payments where workspace_id = $1 and status = 'succeeded'`, [ws]);
    expect(n).toBe(1);
  });

  it("rejects callbacks without the secret", async () => {
    const p = await push(await workspace());
    expect((await post(callbackBody(p), "wrong")).status).toBe(401);
    expect((await payments.getPayment(p.id))!.status).toBe("pending");
  });

  it("ignores a callback for a prompt that isn't ours", async () => {
    const res = await post({ Body: { stkCallback: { CheckoutRequestID: "ws_CO_nope", ResultCode: 0 } } });
    expect(await res.json()).toEqual({ ResultCode: 0, ResultDesc: "Accepted" });
  });

  it("doesn't trust a posted success that Safaricom's own record contradicts", async () => {
    const p = await push(await workspace());
    queryFor[p.provider_ref!] = { ResponseCode: "0", ResultCode: "1032", ResultDesc: "Request cancelled by user" };
    await post(callbackBody(p));
    expect(await payments.getPayment(p.id)).toMatchObject({ status: "failed", failure_reason: "The M-Pesa prompt was cancelled." });
  });

  it("waits, rather than guesses, when the check is still settling and the posted success is incomplete", async () => {
    const p = await push(await workspace());
    await post(callbackBody(p, { receipt: null }));
    expect((await payments.getPayment(p.id))!.status).toBe("pending");
  });

  it("refuses a payment smaller than the price", async () => {
    const p = await push(await workspace());
    queryFor[p.provider_ref!] = paid;
    await post(callbackBody(p, { amount: 10 }));
    expect((await payments.getPayment(p.id))!.status).toBe("failed");
  });

  it("explains a cancelled prompt in plain words", async () => {
    const p = await push(await workspace());
    await post(callbackBody(p, { code: 1032, desc: "Request cancelled by user" }));
    expect(await payments.getPayment(p.id)).toMatchObject({ status: "failed", failure_reason: "The M-Pesa prompt was cancelled." });
  });

  it("honours a confirmation that arrives after we'd given up", async () => {
    const ws = await workspace();
    const p = await push(ws);
    await payments.markFailed(p.id, "We didn't hear back from M-Pesa.");
    queryFor[p.provider_ref!] = paid;
    await post(callbackBody(p, { receipt: "SLATE12345" }));
    expect(await payments.getPayment(p.id)).toMatchObject({ status: "succeeded", receipt: "SLATE12345" });
    expect(await subscription(ws)).toMatchObject({ status: "active" });
  });

  it("asks Safaricom directly when the callback is slow", async () => {
    const ws = await workspace();
    const p = await push(ws);
    await d.query(`update payments set created_at = now() - interval '20 seconds' where id = $1`, [p.id]);
    queryFor[p.provider_ref!] = paid;
    const fresh = await payments.refreshPending((await payments.getPayment(p.id))!);
    expect(fresh.status).toBe("succeeded");
    expect(await subscription(ws)).toMatchObject({ status: "active" });
  });

  it("keeps waiting while Safaricom says the payment is still processing", async () => {
    const p = await push(await workspace());
    await d.query(`update payments set created_at = now() - interval '20 seconds' where id = $1`, [p.id]);
    const fresh = await payments.refreshPending((await payments.getPayment(p.id))!);
    expect(fresh.status).toBe("pending");
  });

  it("counts a paid first prompt when a second one was sent", async () => {
    const ws = await workspace();
    const first = await push(ws);
    const second = await push(ws);
    queryFor[first.provider_ref!] = paid;
    await post(callbackBody(first));
    expect(await payments.siblingSucceeded(second)).toBe(true);
  });

  it("limits how many prompts one account can send", async () => {
    const ws = await workspace();
    for (let i = 0; i < 5; i++) await push(ws);
    const r = await payments.startPayment({ workspaceId: ws, email: "a@b.c", method: "mpesa", phone: "0712345678" });
    expect(r).toMatchObject({ ok: false, error: expect.stringContaining("Wait ten minutes") });
  });
});

describe("Daraja on a Till", () => {
  it("signs with the store number and pays the till (Buy Goods)", async () => {
    process.env.MPESA_TRANSACTION_TYPE = "till";
    process.env.MPESA_TILL_NUMBER = "5123456";
    vi.resetModules();
    const fresh = await import("./payments/daraja");
    await fresh.stkPush({ phone: "254712345678", amount: 2500, accountReference: "Suppli Afya!", description: "Suppli Afya" });
    const req = sent.find((s) => s.url.endsWith("/processrequest"))!;
    expect(req.body).toMatchObject({ BusinessShortCode: "600123", PartyB: "5123456", TransactionType: "CustomerBuyGoodsOnline", AccountReference: "SuppliAfya" });
    delete process.env.MPESA_TRANSACTION_TYPE;
    delete process.env.MPESA_TILL_NUMBER;
  });
});

describe("Daraja safety", () => {
  it("never runs the live site on sandbox keys", async () => {
    process.env.MPESA_ENV = "sandbox";
    process.env.VERCEL_ENV = "production";
    vi.resetModules();
    const env = await import("./env");
    expect(env.mpesaConfigured()).toBe(false);
    process.env.VERCEL_ENV = "preview";
    expect(env.mpesaConfigured()).toBe(true);
    process.env.MPESA_ENV = "production";
    delete process.env.VERCEL_ENV;
  });
});
