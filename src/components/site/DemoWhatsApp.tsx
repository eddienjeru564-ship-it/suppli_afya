"use client";

import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import { PhoneFrame } from "@/components/check/PhoneFrame";
import { initials } from "@/components/portal/ui";
import { WaText } from "./Screens";
import { KATE } from "./story";

const ease = [0.22, 1, 0.36, 1] as const;

/** What the visitor has answered so far, for the message that's writing itself. */
export interface Draft {
  name?: string;
  age?: number;
  /** As the message words them: "1. Energy  2. Joints". */
  goals?: string;
  /** "a focused plan (2–3 products)". */
  size?: string;
}

/**
 * Kate's own WhatsApp, the end of the main story: the visitor's plan arrives here as a message
 * that already says who they are, what they want and what was suggested, and Kate starts the
 * conversation from her own phone. Until it's sent, the message shows as a draft with blanks that
 * fill in as the visitor answers, so the payoff is visible before anyone taps. Nothing is sent
 * until they choose to, as in real life. A phone on large screens; a plain chat card on small ones.
 */
export function KateWhatsApp({
  customer,
  message,
  reply,
  draft,
}: {
  /** The customer's first name, once they've sent their plan. */
  customer: string | null;
  /** The enquiry as WhatsApp shows it. */
  message: string | null;
  /** Kate's first reply. */
  reply: string | null;
  /** The message so far, while it isn't sent. */
  draft: Draft;
}) {
  return (
    <PhoneFrame light flush surface="bg-wa-bg" className="mx-auto w-full max-w-[26rem] text-[#111b21] shadow-float lg:max-w-none lg:shadow-none">
      <div className="flex h-full flex-col bg-wa-bg">
        {/* chat header: who Kate is talking to */}
        <div className="flex items-center gap-2.5 bg-wa-deep px-3.5 pb-3 pt-3.5 text-white lg:pt-11">
          <svg viewBox="0 0 16 16" aria-hidden className="h-4 w-4 shrink-0 opacity-80">
            <path d="M10 3 5 8l5 5" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {/* A saved contact shows initials; someone new shows WhatsApp's grey silhouette. */}
          <span className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full bg-[#dfe5e7] text-[0.78rem] font-semibold text-wa-deep">
            {customer ? (
              initials(customer)
            ) : (
              <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden>
                <circle cx="18" cy="14" r="6.5" fill="#aebac1" />
                <path d="M5 33c1.6-6.5 6.8-10 13-10s11.4 3.5 13 10" fill="#aebac1" />
              </svg>
            )}
          </span>
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block truncate text-[0.95rem] font-semibold">{customer ?? "Your customer"}</span>
            <span className="block text-[0.72rem] text-white/75">{customer ? "online" : "from your page"}</span>
          </span>
          <span aria-hidden className="flex shrink-0 items-center gap-4 pr-1 opacity-90">
            <svg viewBox="0 0 20 20" className="h-[1.1rem] w-[1.1rem]" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
              <rect x="1.5" y="5" width="11.5" height="10" rx="2.2" />
              <path d="m13 8.5 5-3v9l-5-3" />
            </svg>
            <svg viewBox="0 0 20 20" className="h-[1.05rem] w-[1.05rem]" fill="currentColor">
              <path d="M5.6 2.2c.5-.2 1 0 1.3.4l1.7 2.6c.3.5.2 1.1-.2 1.5l-1.1 1a10.6 10.6 0 0 0 5 5l1-1.1c.4-.4 1-.5 1.5-.2l2.6 1.7c.4.3.6.8.4 1.3l-.6 1.7c-.3.8-1 1.3-1.9 1.3C8.2 17.4 2.6 11.8 2.6 4.7c0-.9.5-1.6 1.3-1.9l1.7-.6Z" />
            </svg>
          </span>
        </div>

        {/* the conversation, anchored to the newest message the way a chat is */}
        <div className="flex min-h-[17rem] flex-1 flex-col justify-end gap-2 overflow-hidden bg-[radial-gradient(rgb(17_27_33/0.045)_1px,transparent_1.2px)] [background-size:15px_15px] px-3 pb-2 pt-4">
          <span className="mx-auto mb-auto shrink-0 rounded-md bg-white/80 px-2.5 py-0.5 text-[0.7rem] text-[#54656f] shadow-sm">Today</span>
          <AnimatePresence initial={false}>
            {!message && (
              <motion.div
                key="draft"
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.3 }}
                className="max-w-[90%] shrink-0"
              >
                <span className="mb-1.5 flex items-center gap-1.5 text-[0.72rem] font-semibold text-[#54656f]">
                  <span className="h-1.5 w-1.5 rounded-full bg-ochre" />
                  Not sent yet · fills in as you answer
                </span>
                <div className="rounded-lg rounded-tl-none border border-dashed border-[#54656f]/40 bg-white/75 px-3 py-2 text-[0.78rem] leading-[1.6]">
                  <p>Hi {KATE.first}, I&apos;ve just done the assessment on your page.</p>
                  <p className="mt-2">
                    <b>About me:</b>{" "}
                    {draft.name ? <Filled>{[draft.name, draft.age].filter(Boolean).join(", ")}</Filled> : <Blank>your name</Blank>}
                  </p>
                  <p>
                    <b>My goals:</b> {draft.goals ? <Filled>{draft.goals}</Filled> : <Blank>what you choose</Blank>}
                  </p>
                  <p>
                    <b>Suggested plan:</b> <Blank>your recommendation</Blank>
                  </p>
                  <p>
                    <b>I&apos;d like to start with:</b> {draft.size ? <Filled>{draft.size}</Filled> : <Blank>how much</Blank>}
                  </p>
                </div>
              </motion.div>
            )}
            {message && (
              <motion.div
                key="message"
                initial={{ opacity: 0, y: 16, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.5, ease }}
                style={{ transformOrigin: "bottom left" }}
                className="max-w-[88%] shrink-0 rounded-lg rounded-tl-none bg-white px-3 pb-1.5 pt-2 text-[0.78rem] leading-[1.45] shadow-sm"
              >
                <WaText text={message} />
                <span className="mt-0.5 block text-right text-[0.64rem] text-[#54656f]">now</span>
              </motion.div>
            )}
            {reply && (
              <motion.div
                key="reply"
                initial={{ opacity: 0, y: 16, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.5, ease }}
                style={{ transformOrigin: "bottom right" }}
                className="ml-auto max-w-[88%] shrink-0 rounded-lg rounded-tr-none bg-wa-bubble px-3 pb-1.5 pt-2 text-[0.78rem] leading-[1.45] shadow-sm"
              >
                {reply}
                <span className="mt-0.5 block text-right text-[0.64rem] text-[#54656f]">now ✓✓</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Kate's composer, so it reads as her phone */}
        <div aria-hidden className="flex items-center gap-2 px-2.5 pb-3 pt-1">
          <span className={clsx("flex-1 rounded-full bg-white px-3.5 py-2 text-[0.8rem] text-[#54656f] shadow-sm")}>Message</span>
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-wa-deep text-white">
            <svg viewBox="0 0 16 16" className="h-4 w-4" fill="currentColor">
              <rect x="5.5" y="1.5" width="5" height="8.5" rx="2.5" />
              <path d="M3.5 7.5a4.5 4.5 0 0 0 9 0M8 12v2.5" stroke="currentColor" strokeWidth="1.4" fill="none" strokeLinecap="round" />
            </svg>
          </span>
        </div>
      </div>
    </PhoneFrame>
  );
}

/** A part of the message the visitor hasn't answered yet: grey, like a field still to fill. */
function Blank({ children }: { children: string }) {
  return <span className="text-[#8696a0] underline decoration-[#8696a0]/50 decoration-dotted underline-offset-[3px]">{children}</span>;
}

/** A part they have: it settles in as they answer. */
function Filled({ children }: { children: string }) {
  return (
    <motion.span key={children} initial={{ backgroundColor: "rgb(217 253 211)" }} animate={{ backgroundColor: "rgb(217 253 211 / 0)" }} transition={{ duration: 1.2 }} className="rounded px-0.5">
      {children}
    </motion.span>
  );
}
