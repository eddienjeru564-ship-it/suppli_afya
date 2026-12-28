"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, WhatsAppIcon } from "@/components/ui/icons";

const Copied = () => (
  <span className="inline-flex items-center gap-1">
    <Check className="copied-pop h-3.5 w-3.5" /> Copied
  </span>
);

/** Ways to share the health check link, ordered by how this distributor's customers reach them. */
export function ShareLink({ url, displayUrl, channels, compact }: { url: string; displayUrl: string; channels: string[]; compact?: boolean }) {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
      setTimeout(() => setCopied(null), 1600);
    } catch {
      /* ignore */
    }
  };

  const status = `Not sure which supplements suit you? Answer a few quick questions on my page and see what could help, and why: ${url}`;
  const caption = `Wondering what could help with your energy, joints, digestion or sleep? My page asks a few quick questions and shows you what suits you and why. ${url}`;

  const ideas = [
    {
      id: "whatsapp",
      show: true,
      title: "Post it on your WhatsApp status",
      body: status,
      action: (
        <a
          href={`https://wa.me/?text=${encodeURIComponent(status)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-wa px-4 text-[0.84rem] font-semibold text-[#06331f]"
        >
          <WhatsAppIcon className="h-3.5 w-3.5" /> Share
        </a>
      ),
    },
    {
      id: "shop",
      show: channels.includes("shop") || channels.includes("referrals"),
      title: channels.includes("shop") ? "Print your QR card for the counter" : "Print cards to hand to customers",
      body: "Anyone who scans it lands on your page, and their answers come to your WhatsApp.",
      action: (
        <Link href="/portal/settings#card" className="inline-flex min-h-10 items-center rounded-full bg-forest px-4 text-[0.84rem] font-semibold text-cream">
          Get the card
        </Link>
      ),
    },
    {
      id: "social",
      show: channels.includes("social"),
      title: "Use this caption on Facebook, Instagram or TikTok",
      body: caption,
      action: (
        <button type="button" onClick={() => copy("social", caption)} className="inline-flex min-h-10 items-center rounded-full border border-ink/15 px-4 text-[0.84rem] font-semibold text-ink">
          {copied === "social" ? <Copied /> : "Copy caption"}
        </button>
      ),
    },
  ]
    .filter((i) => i.show)
    .sort((a, b) => Number(channels.includes(b.id)) - Number(channels.includes(a.id)));

  return (
    <div>
      {/* The whole link is readable on a phone; the actions sit under it, or beside it on wider screens. */}
      <div className="flex flex-col gap-2.5 rounded-xl bg-cream px-3.5 py-3 sm:flex-row sm:items-center sm:gap-3">
        <span className="min-w-0 font-mono text-[0.85rem] leading-snug [overflow-wrap:anywhere] text-forest sm:flex-1">{displayUrl}</span>
        <span className="flex items-center gap-5">
        <button type="button" onClick={() => copy("link", url)} className="-my-3 inline-flex min-h-11 shrink-0 items-center text-[0.82rem] font-semibold text-forest underline underline-offset-2">
          {copied === "link" ? <Copied /> : "Copy link"}
        </button>
        <a href={url} target="_blank" rel="noopener noreferrer" className="-my-3 inline-flex min-h-11 shrink-0 items-center text-[0.82rem] font-semibold text-ink-soft">
          Preview
        </a>
        </span>
      </div>
      {!compact && (
        <ul className="mt-3 grid grid-cols-1 gap-2">
          {ideas.map((i) => (
            <li key={i.id} className="rounded-xl border border-ink/10 p-3.5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="text-[0.92rem] font-semibold text-ink">{i.title}</div>
                  <p className="mt-1 line-clamp-2 text-[0.84rem] leading-snug text-ink-soft">{i.body}</p>
                </div>
                <div className="self-start sm:shrink-0">{i.action}</div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
