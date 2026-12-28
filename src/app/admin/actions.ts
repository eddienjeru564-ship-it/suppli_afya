"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { PLAN } from "@/config/plans";
import { createAdminLink, endAdminSession, requireAdmin, redeemAdminLink } from "@/server/admin/auth";
import { DELIVERABLE_STATUSES, LEAD_STAGES, type DeliverableStatus } from "@/server/admin/data";
import { db } from "@/server/db";
import { sendAdminLink } from "@/server/email";
import { markSucceeded } from "@/server/payments";
import { normaliseKenyanPhone } from "@/server/payments/mpesa";
import * as daraja from "@/server/payments/daraja";
import { mpesaConfigured } from "@/server/env";
import { clientIp, isLimited, recordAttempt } from "@/server/throttle";

const text = (v: FormDataEntryValue | null, max = 2000) => String(v ?? "").trim().slice(0, max);
const date = (v: FormDataEntryValue | null) => {
  const s = text(v, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null;
};
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const id = (v: FormDataEntryValue | null) => {
  const s = text(v, 40);
  if (!UUID.test(s)) throw new Error("Not found");
  return s;
};
export type ActionState = { ok: boolean; message?: string } | null;

// ------------------------------------------------------------------ sign in

/** Always the same answer, so the form doesn't reveal which emails are staff. */
export async function requestAdminLink(_: ActionState, fd: FormData): Promise<ActionState> {
  const email = text(fd.get("email"), 200).toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, message: "Enter your work email." };
  const ip = await clientIp();
  const limited = await isLimited("admin-link-ip", ip);
  if (!limited) await recordAttempt("admin-link-ip", ip);
  const token = limited ? null : await createAdminLink(email);
  if (token) await sendAdminLink(email, token);
  return { ok: true, message: "If that email is on the team list, a sign-in link is on its way. It works once, for 15 minutes." };
}

/** The button on the link's page: a link opened by an email scanner is never spent by the scan. */
export async function confirmAdminLink(fd: FormData) {
  const ok = await redeemAdminLink(text(fd.get("token"), 200));
  redirect(ok ? "/admin" : "/admin/login?expired=1");
}

export async function signOutAdmin() {
  await endAdminSession();
  redirect("/admin/login");
}

// ------------------------------------------------------------------ distributors

const NOTE_KINDS = ["note", "call", "whatsapp", "meeting", "email"] as const;

export async function addNote(_: ActionState, fd: FormData): Promise<ActionState> {
  const a = await requireAdmin();
  const body = text(fd.get("body"));
  if (!body) return { ok: false, message: "Write the note first." };
  const kind = NOTE_KINDS.find((k) => k === fd.get("kind")) ?? "note";
  const workspace = fd.get("workspace_id") ? id(fd.get("workspace_id")) : null;
  const lead = fd.get("lead_id") ? id(fd.get("lead_id")) : null;
  if (!workspace && !lead) return { ok: false, message: "Nothing to attach the note to." };
  const d = await db();
  await d.query(`insert into crm_notes (workspace_id, lead_id, kind, body, author) values ($1, $2, $3, $4, $5)`, [workspace, lead, kind, body, a.email]);
  // Logging a contact can also set the next follow-up in one go.
  const follow = date(fd.get("follow_up_on"));
  if (follow && workspace) await setAccount(workspace, { follow_up_on: follow });
  if (follow && lead) await d.query(`update crm_leads set follow_up_on = $2, updated_at = now() where id = $1`, [lead, follow]);
  if (lead && fd.get("contacted")) await d.query(`update crm_leads set stage = 'contacted', updated_at = now() where id = $1 and stage = 'new'`, [lead]);
  revalidatePath("/admin", "layout");
  return { ok: true, message: "Saved." };
}

async function setAccount(workspaceId: string, v: { follow_up_on?: string | null; tags?: string[]; owner?: string | null }) {
  const d = await db();
  await d.query(
    `insert into crm_accounts (workspace_id, follow_up_on, tags, owner) values ($1, $2, coalesce($3::jsonb, '[]'::jsonb), $4)
     on conflict (workspace_id) do update set
       follow_up_on = case when $5 then excluded.follow_up_on else crm_accounts.follow_up_on end,
       tags = case when $6 then excluded.tags else crm_accounts.tags end,
       owner = case when $7 then excluded.owner else crm_accounts.owner end,
       updated_at = now()`,
    [
      workspaceId,
      v.follow_up_on ?? null,
      v.tags ? JSON.stringify(v.tags) : null,
      v.owner ?? null,
      "follow_up_on" in v,
      "tags" in v,
      "owner" in v,
    ],
  );
}

export async function saveAccount(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const ws = id(fd.get("workspace_id"));
  const tags = text(fd.get("tags"), 300)
    .split(",")
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean)
    .slice(0, 12);
  await setAccount(ws, { follow_up_on: date(fd.get("follow_up_on")), tags, owner: text(fd.get("owner"), 80) || null });
  revalidatePath("/admin", "layout");
  return { ok: true, message: "Saved." };
}

export async function updateDeliverable(fd: FormData) {
  const a = await requireAdmin();
  const did = id(fd.get("id"));
  const status = DELIVERABLE_STATUSES.find((s) => s === fd.get("status")) as DeliverableStatus | undefined;
  const d = await db();
  if (status) {
    await d.query(
      `update deliverables set status = $2,
         done_at = case when $2 in ('done', 'skipped') then coalesce(done_at, now()) else null end,
         done_by = case when $2 in ('done', 'skipped') then coalesce(done_by, $3) else null end
       where id = $1`,
      [did, status, a.email],
    );
  }
  if (fd.has("due_on")) await d.query(`update deliverables set due_on = $2 where id = $1`, [did, date(fd.get("due_on"))]);
  if (fd.has("note")) await d.query(`update deliverables set note = nullif($2, '') where id = $1`, [did, text(fd.get("note"), 500)]);
  revalidatePath("/admin", "layout");
}

/**
 * A payment that didn't go through the site: cash, an M-Pesa sent straight to the till, a bank
 * transfer. It counts exactly like an online one: the subscription moves on a month and the
 * distributor gets their welcome or receipt email.
 */
export async function recordPayment(_: ActionState, fd: FormData): Promise<ActionState> {
  const a = await requireAdmin();
  const ws = id(fd.get("workspace_id"));
  const amount = Math.round(Number(text(fd.get("amount"), 10)));
  if (!Number.isFinite(amount) || amount < 1 || amount > 1_000_000) return { ok: false, message: "Enter the amount in shillings." };
  const how = ({ mpesa: "mpesa", cash: "cash", bank: "bank" } as const)[text(fd.get("method"), 10) as "mpesa"] ?? "mpesa";
  const receipt = text(fd.get("receipt"), 40).toUpperCase() || null;
  if (how === "mpesa" && !receipt) return { ok: false, message: "Add the M-Pesa code from the message, so it can be matched later." };
  const d = await db();
  if (receipt) {
    const dup = await d.query(`select 1 from payments where receipt = $1 and status = 'succeeded' limit 1`, [receipt]);
    if (dup.length) return { ok: false, message: `${receipt} is already recorded.` };
  }
  const phone = normaliseKenyanPhone(text(fd.get("phone"), 20));
  const [p] = await d.query<{ id: string }>(
    `insert into payments (workspace_id, plan, amount, method, provider, phone, receipt, recorded_by)
     values ($1, $7, $2, $3, 'manual', $4, $5, $6) returning id`,
    [ws, amount, how === "mpesa" ? "mpesa" : how, phone, receipt, a.email, PLAN.id],
  );
  await markSucceeded(p.id, receipt, { confirmed: true });
  await d.query(`insert into crm_notes (workspace_id, kind, body, author) values ($1, 'note', $2, $3)`, [
    ws,
    `Recorded a ${how === "mpesa" ? "M-Pesa" : how} payment of KES ${amount.toLocaleString("en-KE")}${receipt ? ` (${receipt})` : ""}.`,
    a.email,
  ]);
  revalidatePath("/admin", "layout");
  return { ok: true, message: "Payment recorded. Their subscription has moved on a month." };
}

// ------------------------------------------------------------------ leads

export async function saveLead(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const name = text(fd.get("name"), 120);
  if (name.length < 2) return { ok: false, message: "Add their name." };
  const phone = normaliseKenyanPhone(text(fd.get("phone"), 20)) ?? (text(fd.get("phone"), 20) || null);
  const values = [
    name,
    phone,
    text(fd.get("email"), 200).toLowerCase() || null,
    text(fd.get("business"), 120) || null,
    text(fd.get("location"), 120) || null,
    text(fd.get("source"), 80) || null,
    LEAD_STAGES.find((s) => s.id === fd.get("stage"))?.id ?? "new",
    date(fd.get("follow_up_on")),
  ];
  const d = await db();
  const existing = fd.get("id") ? id(fd.get("id")) : null;
  let leadId = existing;
  if (existing) {
    await d.query(
      `update crm_leads set name = $2, phone = $3, email = $4, business = $5, location = $6, source = $7, stage = $8, follow_up_on = $9, updated_at = now() where id = $1`,
      [existing, ...values],
    );
  } else {
    const [l] = await d.query<{ id: string }>(
      `insert into crm_leads (name, phone, email, business, location, source, stage, follow_up_on) values ($1, $2, $3, $4, $5, $6, $7, $8) returning id`,
      values,
    );
    leadId = l.id;
  }
  // A lead who has since signed up is linked to their account by email or phone.
  await d.query(
    `update crm_leads l set workspace_id = w.id, stage = case when l.stage in ('new', 'contacted', 'demo') then 'won' else l.stage end
       from workspaces w join users u on u.id = w.owner_id
      where l.id = $1 and l.workspace_id is null and ((l.email is not null and lower(u.email) = l.email) or (l.phone is not null and w.whatsapp = l.phone))`,
    [leadId],
  );
  revalidatePath("/admin", "layout");
  if (!existing) redirect(`/admin/leads/${leadId}`);
  return { ok: true, message: "Saved." };
}

export async function setLeadStage(fd: FormData) {
  await requireAdmin();
  const lid = id(fd.get("id"));
  const stage = LEAD_STAGES.find((s) => s.id === fd.get("stage"))?.id;
  if (!stage) return;
  await (await db()).query(`update crm_leads set stage = $2, updated_at = now() where id = $1`, [lid, stage]);
  revalidatePath("/admin", "layout");
}

// ------------------------------------------------------------------ M-Pesa check

/**
 * Sends a KES 1 prompt to a team phone, to prove the Daraja keys, shortcode and passkey work
 * end to end. The shilling goes to our own Paybill or Till. The site's callback ignores it (it
 * isn't a payment of ours), so nothing is activated.
 */
export async function testMpesa(_: ActionState, fd: FormData): Promise<ActionState & { checkout?: string }> {
  await requireAdmin();
  if (!mpesaConfigured()) return { ok: false, message: "M-Pesa isn't configured yet: add the MPESA_ keys in Vercel and redeploy." };
  const phone = normaliseKenyanPhone(text(fd.get("phone"), 20));
  if (!phone) return { ok: false, message: "Enter the phone to send the prompt to, like 0712 345 678." };
  try {
    const r = await daraja.stkPush({ phone, amount: 1, accountReference: "SuppliAfya", description: "Setup check" });
    return { ok: true, checkout: r.checkoutRequestId, message: "Prompt sent. Enter the PIN on the phone, then press Check result." };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Safaricom didn't accept the prompt." };
  }
}

export async function checkMpesa(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const checkout = text(fd.get("checkout"), 80);
  if (!checkout) return { ok: false, message: "Send a prompt first." };
  const o = await daraja.query(checkout).catch(() => ({ state: "pending" }) as const);
  if (o.state === "success") return { ok: true, message: "Paid. M-Pesa works end to end: keys, shortcode, passkey and prompt." };
  if (o.state === "failed") return { ok: false, message: `The prompt ended without paying: ${o.reason ?? o.code ?? "no reason given"}. The keys work; the payment didn't go through.` };
  return { ok: false, message: "Still waiting for the phone. Enter the PIN, then check again." };
}
