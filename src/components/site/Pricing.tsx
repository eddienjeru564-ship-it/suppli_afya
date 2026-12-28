import clsx from "clsx";
import type { ReactNode } from "react";
import { FOUNDING, FOUNDING_PRICE, FOUNDING_SAVING, MONTHLY_PRICE, PLAN, SETUP_PRICE, kes, type FeatureGroup } from "@/config/plans";
import { LogoMark } from "@/components/brand/Logo";
import { ButtonLink } from "@/components/ui/Button";
import { Check } from "@/components/ui/icons";
import { Reveal } from "@/components/ui/Reveal";
import { MPesa, keepTogether } from "@/components/ui/KeepTogether";
import { TeamWhatsApp } from "./TeamWhatsApp";
import { WorthIt } from "./WorthIt";

/** One small drawing per part of the work: the shop, the follow-up, the payment, the setup. */
const ICON: Record<FeatureGroup["id"], ReactNode> = {
  choose: (
    <svg
      viewBox="0 0 20 20"
      aria-hidden
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 8.5V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8.5" />
      <path d="M2.5 4.5 4 2.75h12l1.5 1.75v1.75a2.25 2.25 0 0 1-4.5 0 2.25 2.25 0 0 1-4.5 0 2.25 2.25 0 0 1-4.5 0Z" />
      <path d="M8 17v-4.25h4V17" />
    </svg>
  ),
  follow: (
    <svg
      viewBox="0 0 20 20"
      aria-hidden
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="3.5" width="14" height="13.5" rx="2" />
      <path d="M3 7.5h14M7 2v3M13 2v3" />
      <path d="m7.5 12 1.75 1.75L12.75 10" />
    </svg>
  ),
  setup: (
    <svg
      viewBox="0 0 20 20"
      aria-hidden
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M10 2.5 12.2 7l4.8.6-3.5 3.3.9 4.8L10 13.4l-4.4 2.3.9-4.8L3 7.6 7.8 7Z" />
    </svg>
  ),
};

/**
 * How to start, and what the setup fee buys. "Live within three days" is the team's own setup
 * checklist (server/admin/data.ts: page_live is due on day 3).
 */
const STEPS = [
  {
    title: "Sign up",
    body: "Create your account and pay by M-Pesa. It takes about two minutes.",
  },
  {
    title: "We set up your wellness page",
    body: "Your products, prices, QR cards and customer app, with your customers moved in.",
  },
  {
    title: "Share it with your customers",
    body: "Put your link on your WhatsApp status and hand out your cards. Enquiries come straight to you.",
  },
];

/** The button that buys: the founding spot while the offer is open. */
const CTA = FOUNDING.open ? "Claim a founding spot" : "Get started";

/** Shown full width under the other two, its items side by side. */
const WIDE: FeatureGroup["id"] = "setup";

const PER_DAY = Math.ceil(PLAN.monthly / 30 / 5) * 5;

/**
 * The offer, and the end of the page. One subscription with everything in it, so the section can
 * spend its space on what's included rather than on comparing plans: the price card, the four parts
 * of the work it covers, and what the setup fee pays for.
 */
export function Pricing() {
  return (
    <section id="pricing" className="relative overflow-hidden bg-sand/40 py-16 sm:py-24 lg:py-28">
      {/* A soft light behind the offer, like morning on the tea estate. */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-0 h-[34rem] w-[60rem] max-w-[160vw] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(185_200_174/0.45),transparent)]"
      />
      <div className="container-x relative">
        <Reveal className="mx-auto max-w-[44rem] text-center">
          <h2 className="display-lg mx-auto max-w-[18ch] text-ink">One price, and we set it all up</h2>
          <p className="lede mx-auto mt-5 max-w-[36rem]">
            {FOUNDING.open
              ? `Everything below is included, and our team does the setup. Founding price for our first ${FOUNDING.spots} distributors.`
              : "Everything below is included, and our team does the setup."}
          </p>
        </Reveal>

        <div className="mx-auto mt-12 grid max-w-[30rem] grid-cols-1 gap-5 sm:mt-14 md:max-w-[46rem] lg:max-w-[58rem] xl:max-w-[72rem] xl:grid-cols-[minmax(0,25rem)_minmax(0,1fr)] xl:items-start xl:gap-7">
          <Reveal className="min-w-0 xl:sticky xl:top-24">
            <PriceCard />
          </Reveal>
          {/* Sell and Follow up side by side, Done for you full width beneath. On phones they stack in that order. */}
          <ul className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 lg:gap-5">
            {PLAN.groups.map((g, i) => (
              <Reveal as="li" key={g.id} delay={0.05 + 0.05 * i} className={clsx("min-w-0", g.id === WIDE && "md:col-span-2")}>
                <Group group={g} wide={g.id === WIDE} />
              </Reveal>
            ))}
          </ul>
        </div>

        <Reveal>
          <WorthIt monthly={PLAN.monthly} />
        </Reveal>

        <Setup />
      </div>
    </section>
  );
}

function PriceCard() {
  return (
    <div className="price-card relative isolate overflow-hidden rounded-[2rem] bg-forest p-6 text-cream shadow-float ring-1 ring-forest-deep transition-transform duration-700 ease-[var(--ease-soft)] sm:p-8 [@media(hover:hover)]:hover:-translate-y-1 motion-reduce:hover:translate-y-0">
      <div aria-hidden className="price-sheen pointer-events-none absolute inset-0 -z-10" />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-16 -top-20 -z-10 h-56 w-56 rounded-full bg-[radial-gradient(closest-side,rgb(185_200_174/0.22),transparent)]"
      />

      <div className="md:grid md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:gap-10 xl:block">
        <div>
          <div className="flex items-center gap-2.5">
            <LogoMark tone="cream" className="h-8 w-auto" />
            <span className="text-[0.95rem] font-semibold tracking-[0.01em] text-cream/85">{PLAN.name}</span>
          </div>

          {FOUNDING.open && (
            <div className="mt-6 inline-flex rounded-full bg-ochre/90 px-3 py-1 text-[0.78rem] font-semibold text-forest-deep">
              Founding offer
            </div>
          )}

          <div className={FOUNDING.open ? "mt-5" : "mt-7"}>
            <div className="text-[0.8rem] font-semibold text-sage">Setup and your first month</div>
            <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2">
              <span className="whitespace-nowrap font-display text-[min(3.1rem,13.5vw)] leading-none tracking-[-0.025em] sm:text-[3.5rem]">
                {kes(FOUNDING.open ? FOUNDING.setupFee : PLAN.setupFee)}
              </span>
              <span className="text-[1rem] text-cream/70">once</span>
              {FOUNDING.open && <s className="text-[1.05rem] text-cream/65">{kes(PLAN.setupFee)}</s>}
            </div>
            <p className="mt-2 text-[0.95rem] leading-snug text-cream/80">
              {FOUNDING.open ? `You save ${FOUNDING_SAVING}. Full setup by our team, plus your first month.` : "Full setup by our team, plus your first month."}
            </p>
          </div>

          <div aria-hidden className="my-6 flex items-center gap-3 text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-cream/45">
            <span className="h-px flex-1 bg-cream/15" />
            then
            <span className="h-px flex-1 bg-cream/15" />
          </div>

          <div>
            <div className="flex flex-wrap items-baseline gap-x-2">
              <span className="whitespace-nowrap font-display text-[2.2rem] leading-none tracking-[-0.02em]">{kes(PLAN.monthly)}</span>
              <span className="text-[1rem] text-cream/70">a month</span>
            </div>
            {/* Anchored to what it earns, not what it costs: BF Suma products start around KES 3,000 (docs/BRAIN.md). */}
            <p className="mt-2 text-[0.95rem] leading-snug text-cream/80">
              Less than one product sale a month. Under {kes(PER_DAY)} a day.
            </p>
          </div>
        </div>

        <div className="md:flex md:flex-col md:justify-end xl:block">
          <ButtonLink href="/start" variant="light" size="lg" className="mt-7 w-full" arrow>
            {CTA}
          </ButtonLink>

          <ul className="mt-6 grid gap-2.5 border-t border-cream/10 pt-5 text-[0.9rem] leading-snug text-cream/80">
            <li className="flex items-start gap-2.5">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-sage" />
              <span>
                Pay by <MPesa />
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-sage" />
              <span>No contract. Nothing renews automatically.</span>
            </li>
          </ul>
          <TeamWhatsApp tone="cream" label="Ask us anything first" className="mt-5" />
        </div>
      </div>
    </div>
  );
}

function Group({ group, wide }: { group: FeatureGroup; wide?: boolean }) {
  return (
    <div className="group/card h-full rounded-[1.6rem] bg-paper p-5 ring-1 ring-ink/[0.07] transition-[box-shadow,transform] duration-500 ease-[var(--ease-soft)] hover:-translate-y-0.5 hover:shadow-card sm:p-6">
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sage-soft text-forest transition-colors duration-500 group-hover/card:bg-forest group-hover/card:text-cream">
          {ICON[group.id]}
        </span>
        <h3 className="font-display text-[1.45rem] leading-none text-ink">{group.title}</h3>
      </div>
      <ul className={clsx("mt-5 grid gap-2.5 md:gap-4", wide && "md:grid-cols-2 md:gap-x-8")}>
        {group.features.map((f) => (
          <li key={f.title} className="flex items-start gap-3">
            <Check className={clsx("mt-[0.2rem] h-4 w-4 shrink-0", f.soon ? "text-ink-mute/60" : "text-moss")} />
            <div className="min-w-0">
              <div className="text-[0.98rem] font-semibold leading-snug text-ink">
                {keepTogether(f.title)}
                {f.soon && (
                  <>
                    {" "}
                    <span className="ml-0.5 inline-block translate-y-[-1px] whitespace-nowrap rounded-full bg-sand/70 px-2 py-0.5 align-middle text-[0.68rem] font-semibold text-ink-soft">
                      Coming soon
                    </span>
                  </>
                )}
              </div>
              {/* Titles carry the list on a phone; the detail is for wider screens (and repeats on /start). */}
              <p className="mt-0.5 hidden text-[0.9rem] leading-relaxed text-ink-soft md:block">{keepTogether(f.body)}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Setup() {
  return (
    <div className="mx-auto mt-16 max-w-[72rem] sm:mt-20">
      <Reveal className="text-center">
        <h3 className="font-display text-[1.9rem] leading-tight tracking-[-0.015em] text-ink sm:text-[2.2rem]">
          Live in about three days
        </h3>
      </Reveal>
      <ol className="relative mt-10 grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
        {STEPS.map((s, i) => (
          <Reveal
            as="li"
            key={s.title}
            delay={0.06 * i}
            className="relative flex min-w-0 gap-4 md:block md:rounded-[1.6rem] md:bg-paper/70 md:p-6 md:ring-1 md:ring-ink/[0.07]"
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-forest font-display text-[1.05rem] text-cream">{i + 1}</span>
            <div className="min-w-0">
              <h4 className="pt-1.5 text-[1.05rem] font-semibold text-ink md:mt-4 md:pt-0">{s.title}</h4>
              <p className="mt-1 text-[0.93rem] leading-relaxed text-ink-soft md:mt-1.5">{keepTogether(s.body)}</p>
            </div>
          </Reveal>
        ))}
      </ol>
      <Reveal className="mt-10 flex flex-col items-center gap-3 text-center">
        <ButtonLink href="/start" size="lg" arrow>
          {FOUNDING.open ? "Claim your founding spot" : "Get your page set up"}
        </ButtonLink>
        <p className="text-[0.85rem] text-ink-mute">
          {FOUNDING.open ? FOUNDING_PRICE : SETUP_PRICE} once, then {MONTHLY_PRICE} a month. Questions first?{" "}
          <a href="#faq" className="font-semibold text-forest underline underline-offset-2">
            Read the answers
          </a>
          .
        </p>
        <TeamWhatsApp />
      </Reveal>
    </div>
  );
}
