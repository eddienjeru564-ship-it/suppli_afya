import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "../db";
import { env } from "../env";

/**
 * Staff access to the company dashboard. Nobody has a password: an email on ADMIN_EMAILS gets a
 * one-time sign-in link (15 minutes, works once), which opens a 12-hour session on its own cookie,
 * separate from distributors' sessions. Removing an email from ADMIN_EMAILS locks it out at once,
 * because every request checks the list again.
 */
export const ADMIN_COOKIE = "sa_admin";
const LINK_MINUTES = 15;
const SESSION_HOURS = 12;

const sha = (t: string) => createHash("sha256").update(t).digest("hex");

export function isAdminEmail(email: string) {
  return env.adminEmails.includes(email.trim().toLowerCase());
}

/** A sign-in link for a staff email, or null for any other address (the caller says the same either way). */
export async function createAdminLink(email: string): Promise<string | null> {
  const e = email.trim().toLowerCase();
  if (!isAdminEmail(e)) return null;
  const d = await db();
  // At most five links in 15 minutes for one address.
  const [{ n }] = await d.query<{ n: number }>(
    `select count(*)::int as n from admin_links where email = $1 and created_at > now() - interval '15 minutes'`,
    [e],
  );
  if (n >= 5) return null;
  const token = randomBytes(32).toString("base64url");
  await d.query(`insert into admin_links (token_hash, email, expires_at) values ($1, $2, now() + interval '${LINK_MINUTES} minutes')`, [
    sha(token),
    e,
  ]);
  return token;
}

/** Spends a link and opens a session. Returns false for an unknown, used or expired link. */
export async function redeemAdminLink(token: string): Promise<boolean> {
  const d = await db();
  const [link] = await d.query<{ email: string }>(
    `update admin_links set used_at = now()
      where token_hash = $1 and used_at is null and expires_at > now() returning email`,
    [sha(token)],
  );
  if (!link || !isAdminEmail(link.email)) return false;
  const session = randomBytes(32).toString("base64url");
  await d.query(`insert into admin_sessions (token_hash, email, expires_at) values ($1, $2, now() + interval '${SESSION_HOURS} hours')`, [
    sha(session),
    link.email,
  ]);
  (await cookies()).set(ADMIN_COOKIE, session, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.isProduction,
    path: "/",
    maxAge: SESSION_HOURS * 3600,
  });
  return true;
}

/** The signed-in staff member's email, or null. */
export const getAdmin = cache(async (): Promise<{ email: string } | null> => {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!token) return null;
  const d = await db();
  const [s] = await d.query<{ email: string }>(`select email from admin_sessions where token_hash = $1 and expires_at > now()`, [sha(token)]);
  if (!s || !isAdminEmail(s.email)) return null;
  return { email: s.email };
});

/** For every dashboard page and action: the staff member, or off to the sign-in page. */
export async function requireAdmin(): Promise<{ email: string }> {
  const a = await getAdmin();
  if (!a) redirect("/admin/login");
  return a;
}

export async function endAdminSession() {
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE)?.value;
  if (token) await (await db()).query(`delete from admin_sessions where token_hash = $1`, [sha(token)]);
  store.delete(ADMIN_COOKIE);
}
