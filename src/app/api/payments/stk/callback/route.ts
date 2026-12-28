import { timingSafeEqual } from "node:crypto";
import { db } from "@/server/db";
import { mpesaConfigured } from "@/server/env";
import { applyMpesaOutcome, type PaymentRow } from "@/server/payments";
import * as daraja from "@/server/payments/daraja";

/** What Safaricom expects back, whatever happened: anything else and it retries. */
const accepted = () => Response.json({ ResultCode: 0, ResultDesc: "Accepted" });

/**
 * Safaricom posts the STK Push result here. Daraja doesn't sign callbacks, so:
 * - the URL carries a secret token,
 * - we only act on an M-Pesa payment of ours, matched by its CheckoutRequestID,
 * - a posted success is checked against Safaricom's own status query before it counts.
 */
export async function POST(req: Request) {
  const token = new URL(req.url).searchParams.get("token") ?? "";
  const expected = mpesaConfigured() ? daraja.callbackToken() : "";
  const ok = expected.length > 0 && token.length === expected.length && timingSafeEqual(Buffer.from(token), Buffer.from(expected));
  if (!ok) return Response.json({ ResultCode: 1, ResultDesc: "Rejected" }, { status: 401 });

  // A real callback is well under a kilobyte; anything huge isn't from Safaricom.
  const text = await req.text().catch(() => "");
  if (text.length > 20_000) return accepted();
  let body: unknown = null;
  try {
    body = JSON.parse(text);
  } catch {
    /* parseCallback rejects it below */
  }
  const cb = daraja.parseCallback(body);
  if (!cb) return accepted();

  const d = await db();
  const [p] = await d.query<PaymentRow>(`select * from payments where provider = 'mpesa' and provider_ref = $1`, [cb.checkoutRequestId]);
  if (!p || p.status === "succeeded") return accepted();

  await d.query(`update payments set raw = coalesce(raw, '{}'::jsonb) || jsonb_build_object('callback', $2::jsonb), updated_at = now() where id = $1`, [
    p.id,
    JSON.stringify(body),
  ]);

  let outcome = cb.outcome;
  if (outcome.state === "success") {
    // Safaricom's own record wins over the posted body.
    const checked = await daraja.query(cb.checkoutRequestId).catch(() => ({ state: "pending" }) as const);
    if (checked.state === "failed") outcome = checked;
    // Still settling on Safaricom's side: only a complete success (receipt and amount) is taken as is.
    else if (checked.state === "pending" && (!outcome.receipt || outcome.amount === null)) return accepted();
  }
  await applyMpesaOutcome(p, outcome);
  return accepted();
}
