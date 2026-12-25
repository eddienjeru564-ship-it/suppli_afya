import { PackArt } from "@/components/check/ProductGlyph";
import { Reveal } from "@/components/ui/Reveal";
import { KATE, SARAH, SUGGESTED } from "./story";

/**
 * Why the distributor stops repeating themselves: every suggestion arrives with its reason, tied to
 * what the customer said. Sarah's two products and their reasons are the story's (story.ts), which
 * story.test.ts checks against the real engine, so the card shows what a customer really reads.
 */
export function Understand() {
  return (
    <section id="understand" className="py-16 sm:py-24 lg:py-28">
      <div className="container-x grid grid-cols-1 items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-20">
        <Reveal>
          <h2 className="display-lg max-w-[15ch] text-ink">Stop explaining the same products in every chat</h2>
          <p className="lede mt-6 max-w-[32rem]">
            Every suggestion comes with its reason, in plain words. Customers message you already knowing what they&apos;re
            buying.
          </p>
        </Reveal>

        <Reveal delay={0.08}>
          <figure className="mx-auto max-w-[30rem]">
            <figcaption className="mb-3 text-center text-[0.85rem] font-semibold text-ink-mute">
              {SARAH.name}&apos;s suggestions on {KATE.first}&apos;s page
            </figcaption>
            <ul className="overflow-hidden rounded-[1.5rem] border border-ink/10 bg-paper shadow-card">
              {SUGGESTED.map((p, i) => (
                <li key={p.id} className={i > 0 ? "pop-in border-t border-ink/[0.07]" : "pop-in"}>
                  <div className="flex gap-4 p-5">
                    <div className="grid h-16 w-14 shrink-0 place-items-center rounded-xl bg-[radial-gradient(120%_90%_at_50%_30%,#ffffff_0%,#fbf8f2_55%,#efe7d9_100%)] p-2 ring-1 ring-ink/[0.06]">
                      <PackArt format={p.format} line={p.line} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[0.8rem] font-semibold text-clay">Because {p.because}</p>
                      <h3 className="mt-1 font-display text-[1.3rem] leading-[1.15] text-ink">{p.name}</h3>
                      <p className="mt-1.5 text-[0.92rem] leading-relaxed text-ink-soft">{p.why}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </figure>
        </Reveal>
      </div>
    </section>
  );
}
