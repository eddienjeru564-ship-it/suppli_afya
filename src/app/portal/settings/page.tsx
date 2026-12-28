import Link from "next/link";
import { kes, paymentLabel, planFor } from "@/config/plans";
import { communityUrl, site } from "@/config/site";
import { CommunityLink } from "@/components/portal/Community";
import { BusinessCards, type CardSideView } from "@/components/portal/BusinessCards";
import { CARD_SIDES, cardsFor, extensionFor, isImage } from "@/server/cards";
import { requirePortalAccount, subscriptionState } from "@/server/auth";
import { db } from "@/server/db";
import { businessTypeLabel } from "@/server/distributors";
import { QrCard } from "@/components/brand/QrCard";
import { ShareLink } from "@/components/portal/ShareLink";
import { Card, PageHeader, kesAmount, longDate } from "@/components/portal/ui";
import { buttonClass } from "@/components/ui/Button";
import { AppSettings } from "@/components/pwa/AppSettings";
import { LogoutButton } from "@/components/pwa/LogoutButton";
import { pushConfigured } from "@/server/env";
import { qrSvg } from "@/lib/qr";
import { textsThisMonth } from "@/server/sms";
import { paymentSms, reorderSms } from "@/server/sms/templates";
import { ProfileForm } from "./ProfileForm";
import { SmsSettings } from "./SmsSettings";
import { showWelcomeAgain } from "../actions";

export const metadata = { title: "Settings" };

/** The texts a customer would get, with this distributor's name and number. */
function previews(name: string, whatsapp: string | null) {
  const now = Date.now();
  const sample = { customer: { name: "Sarah Achieng" }, seller: { name, whatsapp }, products: ["Immuno Guard"], stopUrl: `${site.displayDomain}/s/Ab3xK9q` };
  return {
    reorder: reorderSms({ ...sample, dueAt: new Date(now + 3 * 86400_000) }).body,
    payment: paymentSms({ ...sample, amount: 3900, orderedAt: new Date(now - 3 * 86400_000) }).body,
  };
}

export default async function SettingsPage() {
  const a = await requirePortalAccount();
  const w = a.workspace;
  const plan = planFor(w.plan);
  const url = `${site.url}/d/${w.slug}`;
  const displayUrl = `${site.displayDomain}/d/${w.slug}`;
  const svg = await qrSvg(url);
  const phoneSvg = await qrSvg(`${site.url}/portal`);
  const d = await db();
  const payments = await d.query<{ id: string; amount: number; method: string; status: string; receipt: string | null; created_at: Date; plan: string }>(
    `select id, amount, method, status, receipt, created_at, plan from payments where workspace_id = $1 and status <> 'pending' order by created_at desc limit 12`,
    [w.id],
  );
  const state = subscriptionState(a);
  const cards = await cardsFor(w.id);
  const cardSides: CardSideView[] = CARD_SIDES.flatMap((side) => {
    const c = cards[side];
    return c ? [{ side, image: isImage(c.content_type), version: new Date(c.updated_at).getTime(), ext: extensionFor(c.content_type) }] : [];
  });

  const smsPreviews = previews(w.owner_name ?? "", w.whatsapp);
  const sentThisMonth = await textsThisMonth(w.id);

  return (
    <div className="grid grid-cols-1 gap-10">
      <PageHeader title="Settings" sub={a.user.email} />

      <section id="business-cards" className="scroll-mt-20">
        <h2 className="mb-3 font-display text-[1.15rem] text-ink">Your business cards</h2>
        {cardSides.length > 0 ? (
          <Card className="p-5 sm:p-6">
            <BusinessCards sides={cardSides} slug={w.slug ?? "suppli-afya"} />
            <p className="mt-5 text-[0.88rem] leading-relaxed text-ink-soft">
              Download each side to send to a printer, or share the back on WhatsApp so people can scan it from their phone.
            </p>
          </Card>
        ) : (
          <Card className="p-5 text-[0.93rem] leading-relaxed text-ink-soft sm:p-6">
            The team is designing your cards. When they&apos;re ready, the front and back will be here for you to download
            and print. Until then, the QR card below works the same way.
          </Card>
        )}
      </section>

      <section id="card" className="scroll-mt-20">
        <h2 className="mb-3 font-display text-[1.15rem] text-ink">Your link and QR card</h2>
        <div className="grid items-center gap-8 lg:grid-cols-2">
          <Card className="p-5">
            <ShareLink url={url} displayUrl={displayUrl} channels={w.channels} compact />
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href="/card" target="_blank" className={buttonClass("primary", "md")}>
                Print QR cards
              </Link>
              <a href={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`} download={`suppli-afya-${w.slug}-qr.svg`} className={buttonClass("secondary", "md")}>
                Download QR code
              </a>
            </div>
          </Card>
          <div className="py-6">
            <QrCard
              name={w.owner_name ?? ""}
              tagline={[w.business_name && w.business_name !== w.owner_name ? w.business_name : businessTypeLabel(w.business_type), w.location].filter(Boolean).join(" · ")}
              url={url}
              displayUrl={displayUrl}
              svg={svg}
            />
          </div>
        </div>
      </section>

      <section id="app" className="scroll-mt-20">
        <h2 className="mb-3 font-display text-[1.15rem] text-ink">Suppli Afya on your phone</h2>
        <AppSettings phoneQrSvg={phoneSvg} pushEnabled={pushConfigured()} />
        <Card className="mt-3 flex flex-wrap items-center justify-between gap-3 p-5 sm:p-6">
          <div className="min-w-0">
            <div className="font-semibold text-ink">Getting around the app</div>
            <p className="mt-0.5 text-[0.9rem] leading-snug text-ink-soft">See what each tab is for, like the first time you opened it.</p>
          </div>
          <form action={showWelcomeAgain}>
            <button type="submit" className={buttonClass("secondary", "md")}>
              Show me around again
            </button>
          </form>
        </Card>
      </section>

      {communityUrl && (
        <section id="community" className="scroll-mt-20">
          <h2 className="mb-3 font-display text-[1.15rem] text-ink">Distributor community</h2>
          <Card className="p-5 sm:p-6">
            <CommunityLink url={communityUrl} />
          </Card>
        </section>
      )}

      <section id="texts" className="scroll-mt-20">
        <h2 className="mb-3 font-display text-[1.15rem] text-ink">Reminder texts to customers</h2>
        <SmsSettings initial={{ reorder: w.sms_reorder, payment: w.sms_payment }} previews={smsPreviews} sentThisMonth={sentThisMonth} />
      </section>

      <section>
        <h2 className="mb-3 font-display text-[1.15rem] text-ink">Your business</h2>
        <Card className="p-5 sm:p-6">
          <ProfileForm
            initial={{
              owner_name: w.owner_name ?? "",
              business_name: w.business_name ?? "",
              location: w.location ?? "",
              business_type: w.business_type ?? "",
              whatsapp: w.whatsapp ?? "",
              channels: w.channels,
              goals: w.goals,
            }}
          />
        </Card>
      </section>

      <section id="your-customers" className="scroll-mt-20">
        <h2 className="mb-3 font-display text-[1.15rem] text-ink">Your customer list</h2>
        <Card className="flex flex-wrap items-center justify-between gap-3 p-5 sm:p-6">
          <p className="min-w-0 max-w-md text-[0.93rem] leading-relaxed text-ink-soft">
            Everyone you&apos;ve added, with their orders and reorder dates, as a file you can open in Excel or Google Sheets. It&apos;s yours to keep.
          </p>
          <a href="/export/customers" download className={buttonClass("secondary", "md")}>
            Download my customers
          </a>
        </Card>
      </section>

      <section>
        <h2 className="mb-3 font-display text-[1.15rem] text-ink">Subscription and billing</h2>
        <Card className="p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="font-display text-[1.5rem] text-ink">
                {plan.name} · {kes(plan.monthly)} <span className="text-[1rem] text-ink-mute">a month</span>
              </div>
              <p className="mt-1 text-[0.93rem] text-ink-soft">
                {state === "grace"
                  ? `Ended on ${longDate(a.subscription?.current_period_end ?? null)}. Renew to keep your link working.`
                  : `Paid until ${longDate(a.subscription?.current_period_end ?? null)}. Nothing renews automatically.`}
              </p>
            </div>
            <Link href="/start/pay?renew=1" className={buttonClass("primary", "md")}>
              Renew
            </Link>
          </div>
          {payments.length > 0 && (
            <ul className="mt-5 divide-y divide-ink/10 border-t border-ink/10 text-[0.9rem]">
              {payments.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <span className="text-ink">
                    {longDate(p.created_at)} · {paymentLabel(p.amount)}
                  </span>
                  <span className={p.status === "succeeded" ? "text-ink-soft" : "text-clay"}>
                    {kesAmount(p.amount)} by {p.method === "mpesa" ? "M-Pesa" : "card"}
                    {p.status === "succeeded" ? (p.receipt ? ` · ${p.receipt}` : "") : " · didn't go through"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>

      <LogoutButton />
    </div>
  );
}
