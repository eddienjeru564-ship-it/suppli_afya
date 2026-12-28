import { Card, longDate } from "@/components/portal/ui";
import { buttonClass } from "@/components/ui/Button";
import { CARD_SIDES, isImage, type CardInfo, type CardSide } from "@/server/cards";

const MESSAGES: Record<string, { ok: boolean; text: string }> = {
  "saved-front": { ok: true, text: "Front saved. The distributor can download it in Settings now." },
  "saved-back": { ok: true, text: "Back saved. The distributor can download it in Settings now." },
  "removed-front": { ok: true, text: "Front removed." },
  "removed-back": { ok: true, text: "Back removed." },
  "no-file": { ok: false, text: "Choose a file first." },
  "too-big": { ok: false, text: "That file is over 4 MB. Export it a little smaller (a PNG or JPG at 300 dpi is plenty)." },
  "wrong-type": { ok: false, text: "That isn't a PNG, JPG, WebP or PDF file." },
  error: { ok: false, text: "That didn't save. Try again." },
};

const kb = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.round(n / 1024)} KB`);

/** Staff upload each distributor's designed card here; it appears in their Settings to download. */
export function CardUploads({ workspaceId, cards, result }: { workspaceId: string; cards: Partial<Record<CardSide, CardInfo>>; result?: string }) {
  const msg = result ? MESSAGES[result] : undefined;
  return (
    <div className="grid gap-3">
      {msg && (
        <p role={msg.ok ? "status" : "alert"} className={msg.ok ? "text-[0.9rem] text-forest" : "text-[0.9rem] text-clay"}>
          {msg.text}
        </p>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {CARD_SIDES.map((side) => {
          const c = cards[side];
          const src = `/admin/card-design/${workspaceId}?side=${side}&v=${c ? new Date(c.updated_at).getTime() : 0}`;
          return (
            <Card key={side} className="p-4 sm:p-5">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="font-semibold capitalize text-ink">{side}</h3>
                {c && (
                  <span className="text-[0.82rem] text-ink-mute">
                    {kb(c.bytes)} · {longDate(c.updated_at)}
                  </span>
                )}
              </div>
              <div className="mt-3 grid aspect-[7/4] place-items-center overflow-hidden rounded-xl bg-cream ring-1 ring-ink/10">
                {c && isImage(c.content_type) ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={src} alt={`Card ${side}`} className="h-full w-full object-contain" />
                ) : c ? (
                  <a href={src} target="_blank" rel="noopener noreferrer" className="text-[0.9rem] font-semibold text-forest underline underline-offset-2">
                    Open the PDF
                  </a>
                ) : (
                  <span className="text-[0.9rem] text-ink-mute">Not uploaded yet</span>
                )}
              </div>
              <form action={`/admin/card-design/${workspaceId}`} method="post" encType="multipart/form-data" className="mt-3 grid gap-2">
                <input type="hidden" name="side" value={side} />
                <input
                  type="file"
                  name="file"
                  required
                  accept="image/png,image/jpeg,image/webp,application/pdf"
                  aria-label={`${side} of the card`}
                  className="block w-full text-[0.88rem] text-ink-soft file:mr-3 file:h-10 file:rounded-full file:border-0 file:bg-forest/[0.08] file:px-4 file:font-semibold file:text-forest"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <button type="submit" className={buttonClass("primary", "md")}>
                    {c ? "Replace" : "Upload"}
                  </button>
                </div>
              </form>
              {c && (
                <form action={`/admin/card-design/${workspaceId}`} method="post" encType="multipart/form-data" className="mt-1">
                  <input type="hidden" name="side" value={side} />
                  <input type="hidden" name="intent" value="remove" />
                  <button type="submit" className="min-h-11 text-[0.85rem] font-semibold text-clay">
                    Remove
                  </button>
                </form>
              )}
            </Card>
          );
        })}
      </div>
      <p className="text-[0.85rem] text-ink-mute">PNG, JPG, WebP or PDF, up to 4 MB each. Upload the same files you send to the printer.</p>
    </div>
  );
}
