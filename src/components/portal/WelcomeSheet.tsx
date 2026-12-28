"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { finishWelcome } from "@/app/portal/actions";
import { IconCustomers, IconOrders, IconProfile, IconProspects, IconToday } from "./PortalShell";

const ease = [0.22, 1, 0.36, 1] as const;

const TABS: { icon: ReactNode; name: string; body: string }[] = [
  { icon: <IconToday className="h-5 w-5" />, name: "Today", body: "Who to follow up with today, and how your month is going." },
  { icon: <IconProspects className="h-5 w-5" />, name: "Enquiries", body: "People who did the assessment on your page, with their answers and plan." },
  { icon: <IconOrders className="h-5 w-5" />, name: "Orders", body: "Record each sale. We work out when the customer is likely to run out." },
  { icon: <IconCustomers className="h-5 w-5" />, name: "Customers", body: "Everyone who buys from you, and when each one is due to reorder." },
  { icon: <IconProfile className="h-5 w-5" />, name: "Settings", body: "Your link, QR card, business cards and reminder texts." },
];

/**
 * Shown once, the first time a distributor opens Today: one screen that says
 * what each tab is for. Closing it in any way (Got it, the backdrop, Escape)
 * counts as seen. Settings has "Show me around again" to bring it back.
 */
export function WelcomeSheet() {
  const [open, setOpen] = useState(true);
  const [, start] = useTransition();
  const panel = useRef<HTMLDivElement>(null);

  const close = () => {
    setOpen(false);
    start(() => finishWelcome());
  };

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        start(() => finishWelcome());
      }
    };
    window.addEventListener("keydown", onKey);
    panel.current?.focus();
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center">
          <motion.button
            type="button"
            aria-label="Close"
            className="absolute inset-0 bg-ink/40"
            onClick={close}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-labelledby="welcome-title"
            tabIndex={-1}
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ duration: 0.45, ease, delay: 0.15 }}
            className="relative max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-[1.75rem] bg-paper px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-3 shadow-float outline-none sm:rounded-[1.75rem] sm:pb-6"
          >
            <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-ink/15 sm:hidden" aria-hidden />
            <h2 id="welcome-title" className="font-display text-[1.5rem] leading-tight text-ink">
              Here&apos;s your app
            </h2>
            <p className="mt-1.5 text-[0.95rem] leading-relaxed text-ink-soft">Everything lives in four tabs, plus Settings for your page and cards.</p>
            <ul className="mt-5 grid gap-3.5">
              {TABS.map((t, i) => (
                <motion.li
                  key={t.name}
                  className="flex items-start gap-3.5"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, ease, delay: 0.35 + i * 0.06 }}
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-forest/[0.07] text-forest">{t.icon}</span>
                  <span className="min-w-0 pt-0.5">
                    <span className="block text-[0.95rem] font-semibold text-ink">{t.name}</span>
                    <span className="block text-[0.88rem] leading-snug text-ink-soft">{t.body}</span>
                  </span>
                </motion.li>
              ))}
            </ul>
            <button
              type="button"
              onClick={close}
              className="mt-6 h-12 w-full rounded-full bg-forest text-[0.95rem] font-semibold text-cream active:scale-[0.99]"
            >
              Got it
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
