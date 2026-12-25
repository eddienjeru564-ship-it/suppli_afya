import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { kes, paymentLabel, planFor } from "@/config/plans";
import { getAccount, subscriptionState } from "@/server/auth";
import { db } from "@/server/db";
import { ButtonLink } from "@/components/ui/Button";
import { StartShell } from "@/components/start/Shell";
import { Check } from "@/components/ui/icons";

export const metadata: Metadata = { title: "Payment confirmed" };

export default async function WelcomePage() {
  const account = await getAccount();
  if (!account) redirect("/login");
  if (subscriptionState(account) === "inactive") redirect("/start/pay");

  const d = await db();
  const [p] = await d.query<{ amount: number; receipt: string | null; method: string; plan: string }>(
    `select amount, receipt, method, plan from payments where workspace_id = $1 and status = 'succeeded' order by updated_at desc limit 1`,
    [account.workspace.id],
  );
  const plan = planFor(account.subscription!.plan);
  const until = new Date(account.subscription!.current_period_end!).toLocaleDateString("en-KE", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const onboarded = Boolean(account.workspace.onboarded_at);

  return (
    <StartShell step={2}>
      <div className="mx-auto max-w-lg py-6 text-center">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-forest text-cream">
          <Check className="h-6 w-6" />
        </div>
        <h1 className="mt-6 font-display text-[2.4rem] leading-[1.05] tracking-[-0.02em] text-ink sm:text-[3rem]">
          Payment confirmed.
        </h1>
        <p className="mt-3 text-[1.1rem] leading-relaxed text-ink-soft">
          {onboarded ? "Your subscription is renewed." : "Four quick questions, and we'll set up your page."}
        </p>
        <dl className="mx-auto mt-8 grid max-w-sm gap-2 rounded-2xl bg-paper p-5 text-left text-[0.93rem]">
          <div className="flex justify-between gap-4">
            <dt className="text-ink-mute">Subscription</dt>
            <dd className="font-semibold text-ink">{plan.name}</dd>
          </div>
          {p && (
            <div className="flex justify-between gap-4">
              <dt className="text-ink-mute">{paymentLabel(p.amount)}</dt>
              <dd className="text-right font-semibold text-ink">
                {kes(p.amount)} by <span className="whitespace-nowrap">{p.method === "mpesa" ? "M-Pesa" : "card"}</span>
              </dd>
            </div>
          )}
          {p?.receipt && (
            <div className="flex justify-between gap-4">
              <dt className="text-ink-mute">Receipt</dt>
              <dd className="font-mono text-[0.85rem] text-ink">{p.receipt}</dd>
            </div>
          )}
          <div className="flex justify-between gap-4">
            <dt className="text-ink-mute">Active until</dt>
            <dd className="font-semibold text-ink">{until}</dd>
          </div>
        </dl>
        <div className="mt-8">
          <ButtonLink href={onboarded ? "/portal" : "/start/setup"} size="lg" arrow>
            {onboarded ? "Back to my portal" : "Set up my workspace"}
          </ButtonLink>
        </div>
        {!onboarded && (
          <p className="mt-4 text-[0.85rem] text-ink-mute">Four short questions, about two minutes. You can change any answer later.</p>
        )}
      </div>
    </StartShell>
  );
}
