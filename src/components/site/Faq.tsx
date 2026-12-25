"use client";

import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Plus } from "@/components/ui/icons";
import { ButtonLink } from "@/components/ui/Button";
import { FOUNDING, FOUNDING_PRICE, MONTHLY_PRICE, SETUP_PRICE } from "@/config/plans";
import { Reveal } from "@/components/ui/Reveal";
import { keepTogether } from "@/components/ui/KeepTogether";
import { FAQ } from "./faq-data";
import { TeamWhatsApp, teamWhatsAppHref } from "./TeamWhatsApp";


export function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="faq" className="bg-paper py-16 sm:py-24 lg:py-28">
      <div className="container-x grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
        <Reveal>
          <div className="lg:sticky lg:top-28">
            <h2 className="display-lg max-w-[12ch] text-ink">Questions before you start</h2>
            <p className="lede mt-5 max-w-[24rem]">Short answers on setup, price and how it works.</p>
          </div>
        </Reveal>
        <div className="divide-y divide-ink/10 border-y border-ink/10">
          {FAQ.map((f, i) => {
            const isOpen = open === i;
            return (
              <div key={f.q} className="pop-in">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpen(isOpen ? null : i)}
                  className="flex w-full items-center justify-between gap-6 py-6 text-left"
                >
                  <span className="font-display text-[1.3rem] leading-snug text-ink sm:text-[1.45rem]">{keepTogether(f.q)}</span>
                  <span
                    className={clsx(
                      "grid h-8 w-8 shrink-0 place-items-center rounded-full border transition-[transform,background-color,color] duration-300",
                      isOpen ? "rotate-45 border-forest bg-forest text-cream" : "border-ink/15 text-ink",
                    )}
                  >
                    <Plus />
                  </span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <p className="max-w-[40rem] pb-7 text-[1.02rem] leading-relaxed text-ink-soft">{keepTogether(f.a)}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
          {teamWhatsAppHref && (
            <div className="flex flex-wrap items-center justify-between gap-4 py-6">
              <span className="font-display text-[1.3rem] leading-snug text-ink sm:text-[1.45rem]">Still have a question?</span>
              <TeamWhatsApp label="Ask us on WhatsApp" />
            </div>
          )}
        </div>
      </div>

      {/* The one last thing to do, for anyone who read this far. */}
      <Reveal className="container-x mt-16 flex flex-col items-center text-center sm:mt-20">
        <h2 className="font-display text-[1.9rem] leading-tight tracking-[-0.015em] text-ink sm:text-[2.3rem]">
          {FOUNDING.open ? "Be one of our first 10" : "Ready when you are"}
        </h2>
        <p className="mt-3 max-w-[30rem] text-[1rem] leading-relaxed text-ink-soft">
          {FOUNDING.open ? `Setup for ${FOUNDING_PRICE} instead of ${SETUP_PRICE}, then ${MONTHLY_PRICE} a month.` : `${SETUP_PRICE} setup, then ${MONTHLY_PRICE} a month.`}{" "}
          We do the setup. You share your page.
        </p>
        <ButtonLink href="/start" size="lg" className="mt-7" arrow>
          {FOUNDING.open ? "Claim a founding spot" : "Get started"}
        </ButtonLink>
      </Reveal>
    </section>
  );
}
