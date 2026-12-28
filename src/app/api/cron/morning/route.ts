import { timingSafeEqual } from "node:crypto";
import { sendSubscriptionEmails, sendWeeklyDigest } from "@/server/email";
import { env } from "@/server/env";
import { sendMorningReminders } from "@/server/push";
import { sendRenewalTexts, sendSmsReminders } from "@/server/sms";
import { submitToIndexNow } from "@/server/indexnow";
import { pruneAttempts } from "@/server/throttle";

/**
 * Called by the scheduler every morning (see vercel.json). Needs CRON_SECRET. Sends the morning
 * reminder, the emails and texts about subscriptions that are about to end or just ended, and the
 * reminder texts to distributors' customers. 05:00 UTC is 08:00 in Nairobi, a fine time for a text to arrive.
 */
export async function GET(req: Request) {
  const given = Buffer.from(req.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${env.cronSecret}`);
  if (!env.cronSecret || given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const [push, email, sms, renewalTexts, digest, indexnow, attempts] = await Promise.all([
    sendMorningReminders(),
    sendSubscriptionEmails(),
    sendSmsReminders(),
    sendRenewalTexts().catch((e) => (console.error("Renewal texts failed", e), { due: 0, sent: 0 })),
    sendWeeklyDigest().catch((e) => (console.error("Weekly email failed", e), { sent: 0 })),
    submitToIndexNow(),
    pruneAttempts().catch(() => 0),
  ]);
  return Response.json({ push, email, sms, renewalTexts, digest, indexnow, attemptsCleared: attempts });
}
