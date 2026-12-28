"use server";

import { redirect } from "next/navigation";
import { getAccount, nextStepFor, startSession } from "@/server/auth";
import { requestPasswordReset, resetPassword } from "@/server/passwords";
import { clientIp, isLimited, recordAttempt } from "@/server/throttle";

export interface ForgotState {
  sent?: boolean;
  email?: string;
  error?: string;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Always answers the same way, so the form never reveals which emails have an account. */
export async function forgotPassword(_prev: ForgotState, fd: FormData): Promise<ForgotState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  if (!EMAIL.test(email)) return { error: "Please enter a valid email address.", email };
  // Past the limit the answer is the same, and no email goes out.
  const ip = await clientIp();
  if (!(await isLimited("reset-ip", ip))) {
    await recordAttempt("reset-ip", ip);
    await requestPasswordReset(email);
  }
  return { sent: true, email };
}

export interface ResetState {
  error?: string;
  expired?: boolean;
}

export async function choosePassword(_prev: ResetState, fd: FormData): Promise<ResetState> {
  const token = String(fd.get("token") ?? "");
  const password = String(fd.get("password") ?? "");
  if (password.length > 200) return { error: "Use a password of at most 200 characters." };
  const r = await resetPassword(token, password);
  if (!r.ok) return { error: r.error, expired: r.expired };
  await startSession(r.userId);
  redirect(nextStepFor(await getAccount()));
}
