"use client";

import { useTransition } from "react";
import { dismissCommunity } from "@/app/portal/actions";
import { buttonClass } from "@/components/ui/Button";

/**
 * The thank-you and invitation on Today. Shows until they join or say "Not now"; the community
 * stays one tap away in Settings after that. Hidden while NEXT_PUBLIC_COMMUNITY_URL is empty.
 */
export function CommunityInvite({ url }: { url: string }) {
  const [pending, start] = useTransition();
  const hide = () => start(() => dismissCommunity());
  return (
    <div className="rounded-[1.25rem] bg-forest p-5 text-cream sm:p-6">
      <div className="font-display text-[1.35rem] leading-tight">Thank you for choosing Suppli Afya.</div>
      <p className="mt-1.5 max-w-lg text-[0.93rem] leading-relaxed text-cream/80">
        Join our distributor community on WhatsApp. The team shares selling tips and product updates there, answers
        your questions, and distributors share their wins.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={hide}
          className="inline-flex h-11 items-center rounded-full bg-cream px-5 text-[0.88rem] font-semibold text-forest-deep transition-transform active:scale-[0.98]"
        >
          Join the community
        </a>
        <button
          type="button"
          disabled={pending}
          onClick={hide}
          className="h-11 px-2 text-[0.85rem] font-semibold text-cream/75 hover:text-cream"
        >
          Not now
        </button>
      </div>
    </div>
  );
}

/** The permanent way in, in Settings. */
export function CommunityLink({ url }: { url: string }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="max-w-md text-[0.93rem] leading-relaxed text-ink-soft">
        Selling tips, product updates, answers from the team and wins from other distributors, in our WhatsApp community.
      </p>
      <a href={url} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary", "md", "self-start sm:shrink-0")}>
        Open the community
      </a>
    </div>
  );
}
