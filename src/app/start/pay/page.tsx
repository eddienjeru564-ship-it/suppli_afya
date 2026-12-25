import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAccount, nextStepFor, subscriptionState } from "@/server/auth";
import { db } from "@/server/db";
import { foundingSpotsLeft, methodModes } from "@/server/payments";
import { PaymentStep } from "./PaymentStep";

export const metadata: Metadata = { title: "Payment" };

export default async function PayPage(props: PageProps<"/start/pay">) {
  const sp = await props.searchParams;
  const account = await getAccount();
  if (!account) redirect("/start");

  const renew = sp.renew === "1";
  const state = subscriptionState(account);
  if (state !== "inactive" && !renew) redirect(nextStepFor(account));

  const d = await db();
  const [last] = await d.query<{ id: string; phone: string | null; status: string; failure_reason: string | null }>(
    `select id, phone, status, failure_reason from payments where workspace_id = $1 order by created_at desc limit 1`,
    [account.workspace.id],
  );
  const failedHere = typeof sp.payment === "string" && last?.id === sp.payment && last.status === "failed";

  const renewing = Boolean(account.subscription);
  const founding = !renewing && (await foundingSpotsLeft()) > 0;

  return (
    <PaymentStep
      modes={methodModes()}
      email={account.user.email}
      renewing={renewing}
      founding={founding}
      lastPhone={last?.phone ?? null}
      lastFailure={failedHere ? last.failure_reason : null}
    />
  );
}
