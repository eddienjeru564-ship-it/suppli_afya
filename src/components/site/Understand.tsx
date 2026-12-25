import { recommend, goalLabel } from "@/engine";
import { PackArt, FormatLabel } from "@/components/check/ProductGlyph";
import { Check } from "@/components/ui/icons";
import { Reveal } from "@/components/ui/Reveal";
import { KATE, SARAH, SARAH_ANSWERS } from "./story";

/**
 * The second half of the recommendation: the customer understands what they're choosing. The card
 * is the real result, built here by the real engine from Sarah's answers (the same ones the demo
 * story uses), so every word on it is what a customer actually reads. One product in full, the
 * rest by name, to keep the section short (docs/POSITIONING.md).
 */
export function Understand() {
  const result = recommend(SARAH_ANSWERS);
  const [first, ...rest] = result.core;
  if (!first) return null;
  const p = first.product;

  return (
    <section id="understand" className="py-16 sm:py-24 lg:py-28">
      <div className="container-x grid grid-cols-1 items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-20">
        <Reveal>
          <h2 className="display-lg max-w-[16ch] text-ink">Help customers understand what they&apos;re choosing</h2>
          <p className="lede mt-6 max-w-[32rem]">
            Each suggestion says why it suits them, what to expect and what&apos;s in it. You stop explaining the same
            products in every chat.
          </p>
          <p className="mt-6 max-w-[32rem] text-[0.92rem] leading-relaxed text-ink-mute">
            Product facts come from BF&nbsp;Suma packs and listings. It never diagnoses, and it tells customers when to
            check with a doctor first.
          </p>
        </Reveal>

        <Reveal delay={0.08}>
          <figure className="mx-auto max-w-[30rem]">
            <figcaption className="mb-3 text-center text-[0.85rem] font-semibold text-ink-mute">
              What {SARAH.name} sees on {KATE.first}&apos;s page
            </figcaption>
            <article className="overflow-hidden rounded-[1.5rem] border border-ink/10 bg-paper shadow-card">
              <div className="flex gap-4 p-5">
                <div className="grid h-24 w-20 shrink-0 place-items-center rounded-2xl bg-[radial-gradient(120%_90%_at_50%_30%,#ffffff_0%,#fbf8f2_55%,#efe7d9_100%)] p-2.5 ring-1 ring-ink/[0.06]">
                  <PackArt format={p.format} line={p.line} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[0.75rem] font-semibold text-ink-mute">
                    <FormatLabel product={p} /> · {p.line}
                  </div>
                  <h3 className="font-display text-[1.4rem] leading-[1.15] text-ink">{p.name}</h3>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {first.covers.map((g) => (
                      <span key={g} className="rounded-full bg-sage-soft px-2.5 py-0.5 text-[0.72rem] font-semibold text-forest">
                        {goalLabel(g)}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              <dl className="grid gap-3.5 px-5 pb-5 text-[0.92rem] leading-relaxed">
                <div>
                  <dt className="text-[0.78rem] font-semibold text-clay">Why it suits you</dt>
                  <dd className="mt-1 grid gap-1">
                    {first.reasons.slice(0, 2).map((r) => (
                      <span key={r} className="flex gap-2 text-ink">
                        <Check className="mt-1 h-3.5 w-3.5 shrink-0 text-moss" />
                        {r}
                      </span>
                    ))}
                  </dd>
                </div>
                <div>
                  <dt className="text-[0.78rem] font-semibold text-clay">What to expect</dt>
                  <dd className="mt-1 text-ink-soft">{p.expectation}</dd>
                </div>
                {p.keyIngredients.length > 0 && (
                  <div>
                    <dt className="text-[0.78rem] font-semibold text-clay">What&apos;s in it</dt>
                    <dd className="mt-1 text-ink-soft">{p.keyIngredients.join(", ")}</dd>
                  </div>
                )}
              </dl>
              {rest.length > 0 && (
                <div className="border-t border-ink/[0.07] bg-cream/60 px-5 py-3.5 text-[0.88rem] text-ink-soft">
                  Also in {SARAH.name}&apos;s plan:{" "}
                  <span className="font-semibold text-ink">{rest.map((r) => r.product.name).join(", ")}</span>, each
                  explained the same way.
                </div>
              )}
            </article>
          </figure>
        </Reveal>
      </div>
    </section>
  );
}
