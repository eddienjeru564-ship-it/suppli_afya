import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { db } from "./db";

/**
 * Slows down anyone hammering a sensitive form: password guessing, sign-up floods, reset and
 * sign-in-link spam. Counts live in the database, so they hold across every server instance.
 * Keys are hashed, so the table never holds an email or IP in the clear.
 */
export type ThrottleKind = "login-email" | "login-ip" | "signup-ip" | "reset-ip" | "admin-link-ip" | "lead-ip";

/** How many in how many minutes, before the form says "wait". */
export const LIMITS: Record<ThrottleKind, { max: number; minutes: number }> = {
  "login-email": { max: 8, minutes: 15 },
  "login-ip": { max: 40, minutes: 15 },
  "signup-ip": { max: 8, minutes: 60 },
  "reset-ip": { max: 12, minutes: 60 },
  "admin-link-ip": { max: 10, minutes: 15 },
  // Health checks sent from one connection in an hour: a whole chama on one phone is still fine.
  "lead-ip": { max: 60, minutes: 60 },
};

const hash = (k: string) => createHash("sha256").update(k.trim().toLowerCase()).digest("hex").slice(0, 40);

/** The visitor's IP as Vercel reports it, or "unknown" (local development). Route handlers pass their request's headers. */
export async function clientIp(from?: Headers): Promise<string> {
  const h = from ?? (await headers());
  return (h.get("x-vercel-forwarded-for") ?? h.get("x-real-ip") ?? h.get("x-forwarded-for") ?? "unknown").split(",")[0].trim() || "unknown";
}

/** True when this key has used up its allowance for now. */
export async function isLimited(kind: ThrottleKind, key: string): Promise<boolean> {
  const { max, minutes } = LIMITS[kind];
  const d = await db();
  const [{ n }] = await d.query<{ n: number }>(
    `select count(*)::int as n from auth_attempts where kind = $1 and key = $2 and created_at > now() - make_interval(mins => $3)`,
    [kind, hash(key), minutes],
  );
  return n >= max;
}

/** Counts one attempt against the key. */
export async function recordAttempt(kind: ThrottleKind, key: string): Promise<void> {
  const d = await db();
  await d.query(`insert into auth_attempts (kind, key) values ($1, $2)`, [kind, hash(key)]);
}

/** A good sign-in clears the email's count, so a typo or two never builds up. */
export async function clearAttempts(kind: ThrottleKind, key: string): Promise<void> {
  const d = await db();
  await d.query(`delete from auth_attempts where kind = $1 and key = $2`, [kind, hash(key)]);
}

/** Old counts are of no use; the morning job clears them. */
export async function pruneAttempts(): Promise<number> {
  const d = await db();
  const rows = await d.query<{ id: string }>(`delete from auth_attempts where created_at < now() - interval '1 day' returning id`);
  return rows.length;
}
