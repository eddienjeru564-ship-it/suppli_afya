import { pruneAnswers, recommend, type Answers } from "@/engine";
import { distributorBrief, profileFlags } from "@/engine";
import { db, json } from "@/server/db";
import { enquiryNotification, notifyLater } from "@/server/push";
import { distributorBySlug } from "@/server/distributors";
import { normaliseKenyanPhone } from "@/server/payments/mpesa";
import { clientIp, isLimited, recordAttempt } from "@/server/throttle";

// A full set of answers is a few kilobytes; anything far bigger isn't from the health check.
const MAX_ANSWERS = 20_000;
// New prospects one workspace takes in an hour. A chama meeting might send fifty at once;
// a script filling someone's Today list sends thousands.
const HOURLY_LIMIT = 300;

/**
 * Called when a customer taps "Send" at the end of the health check on a
 * distributor's link. Sending is the customer's choice, and it's what shares
 * their answers with that distributor. We recompute the plan on the server
 * rather than trusting what the browser sends, and keep only answers to
 * questions the check actually asked.
 *
 * The customer's name isn't sent: it's only in their own WhatsApp message. An old page that's
 * still open may send one; it's dropped here too. The enquiry is filed under its reference.
 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { slug?: unknown; answers?: unknown; ref?: unknown; phone?: unknown } | null;
  if (!body || typeof body.slug !== "string" || !body.answers || typeof body.answers !== "object" || Array.isArray(body.answers))
    return Response.json({ ok: false }, { status: 400 });
  const ref = typeof body.ref === "string" && /^SA-[A-Z2-9]{4}$/.test(body.ref) ? body.ref : null;
  if (!ref) return Response.json({ ok: false }, { status: 400 });
  if (JSON.stringify(body.answers).length > MAX_ANSWERS) return Response.json({ ok: false }, { status: 413 });

  const ip = await clientIp(req.headers);
  if (await isLimited("lead-ip", ip)) return Response.json({ ok: false }, { status: 429 });
  await recordAttempt("lead-ip", ip);

  const dist = await distributorBySlug(body.slug);
  if (!dist?.workspaceId) return Response.json({ ok: true, stored: false });

  const answers = pruneAnswers(body.answers as Answers);
  delete answers.first_name;
  const result = recommend(answers);
  const p = result.profile;
  const name = `Enquiry ${ref}`;
  const brief = distributorBrief(result);
  const phone = typeof body.phone === "string" ? normaliseKenyanPhone(body.phone.slice(0, 20)) : null;
  const age = p.age !== null && Number.isInteger(p.age) && p.age > 0 && p.age < 120 ? p.age : null;

  const d = await db();
  const [{ recent }] = await d.query<{ recent: number }>(
    `select count(*)::int as recent from prospects where workspace_id = $1 and created_at > now() - interval '1 hour'`,
    [dist.workspaceId],
  );
  if (recent >= HOURLY_LIMIT) return Response.json({ ok: false }, { status: 429 });
  const rows = await d.query<{ id: string; inserted: boolean }>(
    `insert into prospects (workspace_id, ref, name, phone, age, sex, goals, products, flags, preference, result, answers)
     values ($1, $2, $3, $4, $5, $6, $7::jsonb, $8::jsonb, $9::jsonb, $10, $11::jsonb, $12::jsonb)
     on conflict (workspace_id, ref) do update set phone = coalesce(excluded.phone, prospects.phone)
     returning id, (xmax = 0) as inserted`,
    [
      dist.workspaceId,
      ref,
      name,
      phone,
      age,
      p.sex,
      json(p.goals),
      json(result.core.map((c) => c.product.id)),
      json(profileFlags(p)),
      brief.preference,
      json({ ...result, profile: undefined, status: result.status, heard: result.heard, opener: brief.opener, tips: brief.tips }),
      json(answers),
    ],
  );
  await d.query(
    `insert into interactions (workspace_id, prospect_id, kind, body) values ($1, $2, 'health_check', $3)`,
    [dist.workspaceId, rows[0].id, `Did the assessment on your page (${ref}) and sent it on WhatsApp.`],
  );
  // A new enquiry only, not the same one sent twice. After the response, so the customer never waits on it.
  if (rows[0].inserted) notifyLater(dist.workspaceId, enquiryNotification({ id: rows[0].id }));
  return Response.json({ ok: true, stored: true });
}
