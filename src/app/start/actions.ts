"use server";

import { redirect } from "next/navigation";
import { PLAN } from "@/config/plans";
import { endSession, getAccount, hashPassword, nextStepFor, startSession, verifyPassword } from "@/server/auth";
import { db } from "@/server/db";
import { startPayment, type Method, type StartResult } from "@/server/payments";
import { clearAttempts, clientIp, isLimited, recordAttempt } from "@/server/throttle";

export interface FormState {
  error?: string;
  fields?: Record<string, string>;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
/** Longer than any real password; stops a huge one tying up the server. */
const MAX_PASSWORD = 200;
const WAIT = "Too many tries for now. Wait 15 minutes and try again, or reset your password.";
/** A stored hash for an account that doesn't exist, so a wrong email takes as long as a wrong password. */
let decoy: Promise<string> | null = null;

export async function createAccount(_prev: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  const fields = { email };

  if (!EMAIL.test(email)) return { error: "Please enter a valid email address.", fields };
  if (password.length < 8) return { error: "Use a password of at least 8 characters.", fields };
  if (password.length > MAX_PASSWORD) return { error: `Use a password of at most ${MAX_PASSWORD} characters.`, fields };

  const ip = await clientIp();
  if (await isLimited("signup-ip", ip)) return { error: "Too many new accounts from this connection. Try again in an hour.", fields };
  await recordAttempt("signup-ip", ip);

  const d = await db();
  const existing = await d.query(`select 1 from users where email = $1`, [email]);
  if (existing.length) return { error: "exists", fields };

  const [user] = await d.query<{ id: string }>(`insert into users (email, password_hash) values ($1, $2) returning id`, [
    email,
    await hashPassword(password),
  ]);
  await d.query(`insert into workspaces (owner_id, plan) values ($1, $2)`, [user.id, PLAN.id]);
  await startSession(user.id);
  redirect("/start/pay");
}

export async function logIn(_prev: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  const next = String(fd.get("next") ?? "");
  if (!email || !password || password.length > MAX_PASSWORD) return { error: "That email and password don't match. Try again.", fields: { email } };

  const ip = await clientIp();
  if ((await isLimited("login-email", email)) || (await isLimited("login-ip", ip))) return { error: WAIT, fields: { email } };

  const d = await db();
  const [u] = await d.query<{ id: string; password_hash: string }>(`select id, password_hash from users where email = $1`, [email]);
  decoy ??= hashPassword("not-a-real-password");
  const ok = await verifyPassword(password, u ? u.password_hash : await decoy);
  if (!u || !ok) {
    await Promise.all([recordAttempt("login-email", email), recordAttempt("login-ip", ip)]);
    return { error: "That email and password don't match. Try again.", fields: { email } };
  }
  await clearAttempts("login-email", email);
  await startSession(u.id);
  const account = await getAccount();
  const step = nextStepFor(account);
  redirect(step === "/portal" && next.startsWith("/portal") ? next : step);
}

export async function logOut() {
  await endSession();
  redirect("/");
}

export async function beginPayment(input: { method: Method; phone?: string }): Promise<StartResult> {
  const account = await getAccount();
  if (!account) return { ok: false, error: "Your session has ended. Please log in again." };
  const d = await db();
  await d.query(`update workspaces set plan = $2 where id = $1`, [account.workspace.id, PLAN.id]);
  return startPayment({
    workspaceId: account.workspace.id,
    email: account.user.email,
    method: "mpesa",
    phone: input.phone,
    customerName: account.workspace.owner_name ?? account.workspace.business_name ?? undefined,
  });
}
