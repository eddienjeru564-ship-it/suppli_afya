import {
  PRODUCTS_BY_ID,
  checkFirstFlag,
  distributorBrief,
  profileFlags,
  pruneAnswers,
  readBarePlan,
  recommend,
  shareableAnswers,
  type Answers,
  type EngineResult,
} from "@/engine";
import { db, json } from "@/server/db";
import { distributorBySlug } from "@/server/distributors";
import { normaliseKenyanPhone } from "@/server/payments/mpesa";

// A full set of answers is a few kilobytes; anything far bigger isn't from the health check.
const MAX_ANSWERS = 20_000;
// New prospects one workspace takes in an hour. A chama meeting might send fifty at once;
// a script filling someone's Today list sends thousands.
const HOURLY_LIMIT = 300;

/**
 * Called when a customer taps "Send" at the end of the health check on a
 * distributor's link. Sending is the customer's choice, and it's what shares
 * their plan with that distributor. We keep only answers to questions the
 * check actually asked.
 *
 * Health answers are only here when the customer ticked the box to share them
 * (`shareHealth`), and then we recompute the plan rather than trusting the
 * browser. Otherwise the phone sends the finished plan (`plan`) without them. Any
 * that arrive anyway, from an old page, are dropped and never stored.
 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { slug?: unknown; answers?: unknown; ref?: unknown; phone?: unknown; shareHealth?: unknown; plan?: unknown } | null;
  if (!body || typeof body.slug !== "string" || !body.answers || typeof body.answers !== "object" || Array.isArray(body.answers))
    return Response.json({ ok: false }, { status: 400 });
  const ref = typeof body.ref === "string" && /^SA-[A-Z2-9]{4}$/.test(body.ref) ? body.ref : null;
  if (!ref) return Response.json({ ok: false }, { status: 400 });
  if (JSON.stringify(body.answers).length > MAX_ANSWERS) return Response.json({ ok: false }, { status: 413 });

  const dist = await distributorBySlug(body.slug);
  if (!dist?.workspaceId) return Response.json({ ok: true, stored: false });

  const shared = body.shareHealth === true;
  const sent = pruneAnswers(body.answers as Answers);
  const plan = shared ? null : readBarePlan(body.plan);
  if (!shared && body.plan !== undefined && !plan) return Response.json({ ok: false }, { status: 400 });
  const answers = shared ? sent : shareableAnswers(sent);
  const full = recommend(sent);
  const result: EngineResult = shared ? full : withoutReasons(full, plan);
  const p = result.profile;
  if (!p.name) return Response.json({ ok: false }, { status: 400 });
  const brief = distributorBrief(result);
  const phone = typeof body.phone === "string" ? normaliseKenyanPhone(body.phone.slice(0, 20)) : null;
  const age = p.age !== null && Number.isInteger(p.age) && p.age > 0 && p.age < 120 ? p.age : null;

  const d = await db();
  const [{ recent }] = await d.query<{ recent: number }>(
    `select count(*)::int as recent from prospects where workspace_id = $1 and created_at > now() - interval '1 hour'`,
    [dist.workspaceId],
  );
  if (recent >= HOURLY_LIMIT) return Response.json({ ok: false }, { status: 429 });
  const rows = await d.query<{ id: string }>(
    `insert into prospects (workspace_id, ref, name, phone, age, sex, goals, products, flags, preference, result, answers)
     values ($1, $2, $3, $4, $5, $6, $7::jsonb, $8::jsonb, $9::jsonb, $10, $11::jsonb, $12::jsonb)
     on conflict (workspace_id, ref) do update set phone = coalesce(excluded.phone, prospects.phone)
     returning id`,
    [
      dist.workspaceId,
      ref,
      p.name.slice(0, 40),
      phone,
      age,
      p.sex,
      json(p.goals),
      json(result.core.map((c) => c.product.id)),
      json(shared ? profileFlags(p) : checkFirstFlag(result.status)),
      brief.preference,
      json({ ...result, profile: undefined, healthShared: shared, opener: brief.opener, tips: brief.tips }),
      json(answers),
    ],
  );
  await d.query(
    `insert into interactions (workspace_id, prospect_id, kind, body) values ($1, $2, 'health_check', $3)`,
    [dist.workspaceId, rows[0].id, `Did the assessment on your page (${ref}) and sent it on WhatsApp.`],
  );
  return Response.json({ ok: true, stored: true });
}

/** The plan with nothing that says why: the products and whether something needs checking first. */
function withoutReasons(r: EngineResult, plan: ReturnType<typeof readBarePlan>): EngineResult {
  const rec = (role: "core" | "addon") => (id: string) => ({ product: PRODUCTS_BY_ID[id], score: 0, role, covers: [], reasons: [], cautions: [] });
  const { status, core, addons } = plan ?? { status: r.status, core: r.core.map((x) => x.product.id), addons: r.addons.map((x) => x.product.id) };
  return { ...r, status, core: core.map(rec("core")), addons: addons.map(rec("addon")), excluded: [], habits: [], seeDoctor: [], planNotes: [], unmet: [], heard: [] };
}
