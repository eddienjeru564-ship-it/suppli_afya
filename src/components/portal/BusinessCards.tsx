"use client";

import { useEffect, useState } from "react";
import { buttonClass } from "@/components/ui/Button";

export interface CardSideView {
  side: "front" | "back";
  image: boolean;
  version: number;
  ext: string;
}

/**
 * The distributor's designed card, front and back, each downloadable on its own. Where the phone
 * can share files (most phones), "Share" opens the share sheet: save to photos, send on WhatsApp,
 * or post to their status.
 */
export function BusinessCards({ sides, slug }: { sides: CardSideView[]; slug: string }) {
  const [canShare, setCanShare] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    try {
      const probe = new File([new Uint8Array(1)], "card.png", { type: "image/png" });
      setCanShare(typeof navigator.share === "function" && !!navigator.canShare?.({ files: [probe] }));
    } catch {
      setCanShare(false);
    }
  }, []);

  async function share(s: CardSideView) {
    setBusy(s.side);
    try {
      const res = await fetch(`/card-design/${s.side}?v=${s.version}`);
      if (!res.ok) throw new Error("fetch");
      const blob = await res.blob();
      const file = new File([blob], `${slug}-card-${s.side}.${s.ext}`, { type: blob.type });
      await navigator.share({ files: [file] });
    } catch {
      // Closed the share sheet, or the phone refused: nothing to say.
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="grid gap-6 sm:grid-cols-2">
      {sides.map((s) => {
        const src = `/card-design/${s.side}?v=${s.version}`;
        return (
          <figure key={s.side} className="min-w-0">
            <div className="overflow-hidden rounded-[0.9rem] bg-paper shadow-[0_1px_2px_rgba(20,32,26,0.06),0_8px_24px_-12px_rgba(20,32,26,0.25)] ring-1 ring-ink/[0.06]">
              {s.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={src} alt={`Your business card, ${s.side}`} className="block aspect-[7/4] w-full object-cover" loading="lazy" decoding="async" />
              ) : (
                <div className="grid aspect-[7/4] place-items-center text-[0.9rem] text-ink-soft">PDF, ready to print</div>
              )}
            </div>
            <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[0.92rem] font-semibold capitalize text-ink">{s.side}</span>
              <span className="flex gap-2">
                {canShare && (
                  <button type="button" onClick={() => share(s)} disabled={busy === s.side} className={buttonClass("secondary", "md")}>
                    {busy === s.side ? "Opening…" : "Share"}
                  </button>
                )}
                <a href={`${src}&download=1`} download className={buttonClass(canShare ? "secondary" : "primary", "md")}>
                  Download
                </a>
              </span>
            </figcaption>
          </figure>
        );
      })}
    </div>
  );
}
