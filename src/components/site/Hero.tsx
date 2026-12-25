import { Fragment, type CSSProperties } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { FOUNDING, FOUNDING_PRICE, MONTHLY_PRICE, SETUP_PRICE } from "@/config/plans";
import { HeroPhone } from "./HeroPhone";
import { TeamWhatsApp } from "./TeamWhatsApp";

/**
 * The headline in phrases, one per line, so no line ends mid-thought and "BF Suma" never splits.
 * It says what the product does for the distributor's customers, which is what they're selling
 * (docs/POSITIONING.md). Sized to its own column (container units): the longest phrase, "Help every
 * customer", fits one line on a phone at 10.6cqi and on wide screens at 7.8cqi. Sentence case.
 */
const HEADLINE = ["Help every customer", "find the right", "BF\u00a0Suma products"].map((l) => l.split(" "));
/** Where each phrase's words start in the entrance sequence. */
const START = HEADLINE.map((_, l) => HEADLINE.slice(0, l).flat().length);
/** Underlined in clay, like a pen stroke: the point of the whole product. The one mark in the headline. */
const MARKED = new Set(["right"]);
const at = (i: number) => ({ "--i": i }) as CSSProperties;

type Word = { w: string; i: number };

/** Words, each rising inside its own clipping box, with real spaces between the boxes. */
function Words({ items }: { items: Word[] }) {
  return items.map(({ w, i }, k) => (
    <Fragment key={i}>
      <span className="inline-block overflow-hidden pb-[0.08em] align-bottom">
        <span className="inline-block">{w}</span>
      </span>
      {k < items.length - 1 && " "}
    </Fragment>
  ));
}

/**
 * A brush stroke, the weight of the letters' stems, tapered at both ends and drifting up slightly
 * to the right. It fits in the gap above the next line, and is drawn in from the left once the
 * words above it have landed (globals.css: .draw-underline).
 */
function Underline({ i }: { i: number }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 400 24"
      preserveAspectRatio="none"
      className="draw-underline pointer-events-none absolute left-[-3%] top-[0.69em] h-[0.42em] w-[106%] overflow-visible text-clay"
      style={at(i)}
    >
      <path
        fill="currentColor"
        d="M4 15.5C100 10.5 250 8.6 392 7.4C396.5 7 397.5 9.6 393.5 10.4C250 14.2 100 16.8 7 20.2C3.8 21.2 1.6 16.4 4 15.5Z"
      />
    </svg>
  );
}

/**
 * The first screen. Everything a visitor needs to decide (headline, lede, buttons, price) paints on
 * the first frame, with no entrance: on a slow phone a fade-in is the difference between reading the
 * page and leaving it. The underline and the phone are the only motion, and neither holds up reading.
 */
export function Hero() {
  return (
    <section className="relative overflow-hidden pb-16 pt-24 sm:pb-20 sm:pt-32 lg:pb-24 lg:pt-32">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-40 right-[-10%] h-[40rem] w-[40rem] rounded-full bg-[radial-gradient(closest-side,rgb(236_213_193/0.7),transparent)]" />
        <div className="absolute bottom-0 left-[-15%] h-[30rem] w-[30rem] rounded-full bg-[radial-gradient(closest-side,rgb(223_231_214/0.8),transparent)]" />
      </div>

      <div className="container-x grid items-center gap-16 lg:grid-cols-[1.15fr_0.85fr] lg:gap-10">
        <div className="@container">
          {/* One headline: who it's for and what it does. Smaller than display-xl, since it's a sentence. */}
          <p className="mb-5 text-[0.9rem] font-semibold text-moss">For BF&nbsp;Suma distributors in Kenya</p>
          <h1 className="display-xl text-[length:min(10.6cqi,2.6rem)] leading-[1.04] text-ink @min-[30rem]:text-[length:min(7.8cqi,4.4rem)]">
            {/* Each word rises inside its own clipping box; the spaces sit between the boxes, where they
                stay spaces (a space at the end of an inline-block is dropped). The marked words share
                one box for the underline, so it spans both and never splits across lines. */}
            {HEADLINE.map((line, l) => {
              const words = line.map((w, j) => ({ w, i: START[l] + j }));
              const from = words.findIndex((x) => MARKED.has(x.w));
              const to = from < 0 ? -1 : from + words.filter((x) => MARKED.has(x.w)).length;
              const marked = from < 0 ? [] : words.slice(from, to);
              const before = from < 0 ? words : words.slice(0, from);
              const after = from < 0 ? [] : words.slice(to);
              return (
                <Fragment key={l}>
                  <span className="block">
                    <Words items={before} />
                    {marked.length > 0 && (
                      <>
                        {before.length > 0 && " "}
                        <span className="relative inline-block whitespace-nowrap align-bottom">
                          <Words items={marked} />
                          <Underline i={marked[marked.length - 1].i} />
                        </span>
                        {after.length > 0 && " "}
                      </>
                    )}
                    <Words items={after} />
                  </span>
                  {l < HEADLINE.length - 1 && " "}
                </Fragment>
              );
            })}
          </h1>

          <p className="lede mt-7 max-w-[30rem]">
            Your own wellness page, where customers answer a few questions and see what suits them, and why. Then they
            WhatsApp you, ready to order.
          </p>

          <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
            <ButtonLink href="#try" size="lg" arrow>
              Try it as a customer
            </ButtonLink>
            <ButtonLink href="#pricing" size="lg" variant="secondary">
              {FOUNDING.open ? "Claim a founding spot" : "Claim your page"}
            </ButtonLink>
          </div>
          {/* The offer on one line, the monthly price and terms on the next: never a separator left hanging. */}
          <p className="mt-5 text-[0.85rem] leading-relaxed text-ink-mute">
            <span className="block">
              {FOUNDING.open ? (
                <>
                  <span className="font-semibold text-ink">First 10 distributors:</span> {FOUNDING_PRICE} setup{" "}
                  <span className="whitespace-nowrap">
                    (usually <s>{SETUP_PRICE}</s>)
                  </span>
                </>
              ) : (
                <>{SETUP_PRICE} setup, including your first month</>
              )}
            </span>
            <span className="block">
              Then {MONTHLY_PRICE} a month · No contract · <span className="whitespace-nowrap">M-Pesa</span>
            </span>
          </p>
          <TeamWhatsApp className="mt-4" label="Questions? Message our team on WhatsApp" />
        </div>

        {/* Phones and small tablets would stack the phone below the buttons; there the demo further down shows it. */}
        <div className="rise hidden lg:block" style={at(4)}>
          <HeroPhone />
        </div>
      </div>
    </section>
  );
}
