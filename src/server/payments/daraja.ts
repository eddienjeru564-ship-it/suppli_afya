import { createHash } from "node:crypto";
import { env } from "../env";

/**
 * Safaricom Daraja: M-Pesa Express (STK Push) straight from Safaricom, with no aggregator in
 * between, so the only charge is Safaricom's own tariff on the Paybill or Till.
 *
 * - Token:    GET  {base}/oauth/v1/generate?grant_type=client_credentials (Basic key:secret)
 * - Start:    POST {base}/mpesa/stkpush/v1/processrequest   → { CheckoutRequestID, ResponseCode: "0" }
 * - Result:   Safaricom POSTs { Body: { stkCallback: { CheckoutRequestID, ResultCode, CallbackMetadata } } }
 * - Fallback: POST {base}/mpesa/stkpushquery/v1/query       → { ResultCode, ResultDesc }
 *
 * Callbacks aren't signed, so the callback URL carries a secret, and a posted success is only
 * believed once Safaricom's own query agrees (see the callback route).
 */

const BASE = { sandbox: "https://sandbox.safaricom.co.ke", production: "https://api.safaricom.co.ke" } as const;
const base = () => BASE[env.daraja.environment];

/** Paybill: the shortcode receives the money. Till: the store (head office) number signs, the till receives. */
function parties() {
  const d = env.daraja;
  const till = d.transactionType === "till";
  return {
    shortcode: d.shortcode,
    partyB: till ? d.tillNumber || d.shortcode : d.shortcode,
    type: till ? "CustomerBuyGoodsOnline" : "CustomerPayBillOnline",
  };
}

/** yyyyMMddHHmmss in Nairobi time, as Daraja expects. */
export function timestamp(at = new Date()) {
  const eat = new Date(at.getTime() + 3 * 3600_000);
  return eat.toISOString().replace(/[-:T]/g, "").slice(0, 14);
}

/** base64(shortcode + passkey + timestamp). */
export function password(ts: string) {
  return Buffer.from(`${env.daraja.shortcode}${env.daraja.passkey}${ts}`).toString("base64");
}

/** The secret in the callback URL. Set MPESA_CALLBACK_TOKEN, or it's derived from the credentials. */
export function callbackToken() {
  if (env.daraja.callbackToken) return env.daraja.callbackToken;
  const d = env.daraja;
  return createHash("sha256").update(`suppli-afya:stk-callback:${d.consumerKey}:${d.consumerSecret}:${d.shortcode}`).digest("hex").slice(0, 40);
}

/** Daraja rejects callback URLs that contain words like "mpesa" or "safaricom", so the path avoids them. */
export function callbackUrl() {
  return `${env.siteUrl}/api/payments/stk/callback?token=${callbackToken()}`;
}

let cached: { token: string; until: number; key: string } | null = null;

/** An access token, reused until a minute before it expires. */
export async function accessToken(): Promise<string> {
  const d = env.daraja;
  const key = `${d.environment}:${d.consumerKey}`;
  if (cached && cached.key === key && cached.until > Date.now()) return cached.token;
  const res = await fetch(`${base()}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${Buffer.from(`${d.consumerKey}:${d.consumerSecret}`).toString("base64")}` },
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  const body = (await res.json().catch(() => ({}))) as { access_token?: string; expires_in?: string | number };
  if (!res.ok || !body.access_token) throw new Error("M-Pesa payments aren't set up correctly on our side. Please pay by card, or try again later.");
  const life = Number(body.expires_in) || 3599;
  cached = { token: body.access_token, until: Date.now() + (life - 60) * 1000, key };
  return body.access_token;
}

/** For tests: forget the cached token. */
export function resetToken() {
  cached = null;
}

type Json = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : typeof v === "number" ? String(v) : null);

async function call(path: string, payload: Json): Promise<{ ok: boolean; status: number; body: Json }> {
  const res = await fetch(`${base()}/${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${await accessToken()}`, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(payload),
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });
  const body = (await res.json().catch(() => ({}))) as Json;
  // A rejected token: drop it so the next call fetches a new one.
  if (res.status === 401) cached = null;
  return { ok: res.ok, status: res.status, body };
}

/** Sends the M-Pesa prompt. `phone` is 2547XXXXXXXX or 2541XXXXXXXX. */
export async function stkPush(opts: { phone: string; amount: number; accountReference: string; description: string }) {
  const ts = timestamp();
  const p = parties();
  const { ok, status, body } = await call("mpesa/stkpush/v1/processrequest", {
    BusinessShortCode: p.shortcode,
    Password: password(ts),
    Timestamp: ts,
    TransactionType: p.type,
    Amount: Math.round(opts.amount),
    PartyA: opts.phone,
    PartyB: p.partyB,
    PhoneNumber: opts.phone,
    CallBackURL: callbackUrl(),
    // Daraja's limits: 12 and 13 characters.
    AccountReference: opts.accountReference.replace(/[^A-Za-z0-9]/g, "").slice(0, 12) || "SuppliAfya",
    TransactionDesc: opts.description.slice(0, 13),
  });
  const checkoutRequestId = str(body.CheckoutRequestID);
  if (!ok || str(body.ResponseCode) !== "0" || !checkoutRequestId) {
    const m = str(body.errorMessage) ?? str(body.ResponseDescription);
    if (status === 401 || status === 403) throw new Error("M-Pesa payments aren't set up correctly on our side. Please pay by card, or try again later.");
    throw new Error(m ? `M-Pesa couldn't start the payment: ${m}` : "M-Pesa couldn't start the payment. Check the number and try again.");
  }
  return { checkoutRequestId, merchantRequestId: str(body.MerchantRequestID), raw: body };
}

export type StkOutcome =
  | { state: "pending" }
  | { state: "success"; receipt: string | null; amount: number | null }
  | { state: "failed"; code: string | null; reason: string | null };

/** Result codes that mean "still waiting", not "failed". */
const STILL_PROCESSING = new Set(["500.001.1001", "4999"]);

/** Asks Safaricom where a prompt stands. */
export async function query(checkoutRequestId: string): Promise<StkOutcome> {
  const ts = timestamp();
  const { body } = await call("mpesa/stkpushquery/v1/query", {
    BusinessShortCode: parties().shortcode,
    Password: password(ts),
    Timestamp: ts,
    CheckoutRequestID: checkoutRequestId,
  });
  const err = str(body.errorCode);
  if (err) return { state: "pending" }; // "The transaction is being processed", rate limits, hiccups
  const code = str(body.ResultCode);
  if (code === null || STILL_PROCESSING.has(code)) return { state: "pending" };
  if (code === "0") return { state: "success", receipt: null, amount: null };
  return { state: "failed", code, reason: str(body.ResultDesc) };
}

export interface Callback {
  checkoutRequestId: string;
  merchantRequestId: string | null;
  outcome: StkOutcome;
  phone: string | null;
}

/** Reads the body Safaricom posts to the callback URL. */
export function parseCallback(body: unknown): Callback | null {
  const cb = ((body as Json | null)?.Body as Json | undefined)?.stkCallback as Json | undefined;
  if (!cb || typeof cb !== "object") return null;
  const checkoutRequestId = str(cb.CheckoutRequestID);
  if (!checkoutRequestId) return null;
  const items = (((cb.CallbackMetadata as Json | undefined)?.Item as { Name?: string; Value?: unknown }[] | undefined) ?? []).filter(
    (i) => i && typeof i === "object",
  );
  const item = (name: string) => items.find((i) => i.Name === name)?.Value;
  const code = str(cb.ResultCode);
  const amount = Number(item("Amount"));
  return {
    checkoutRequestId,
    merchantRequestId: str(cb.MerchantRequestID),
    phone: str(item("PhoneNumber")),
    outcome:
      code === "0"
        ? { state: "success", receipt: str(item("MpesaReceiptNumber")), amount: Number.isFinite(amount) && amount > 0 ? amount : null }
        : { state: "failed", code, reason: str(cb.ResultDesc) },
  };
}
