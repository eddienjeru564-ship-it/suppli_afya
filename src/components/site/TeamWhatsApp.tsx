import clsx from "clsx";
import { site } from "@/config/site";
import { WhatsAppIcon } from "@/components/ui/icons";

/** What a distributor sends us, written for them so the first message is one tap. */
const HELLO = "Hi, I sell BF Suma products and I'd like to know more about Suppli Afya.";

export const teamWhatsAppHref = site.teamWhatsApp
  ? `https://wa.me/${site.teamWhatsApp}?text=${encodeURIComponent(HELLO)}`
  : "";

/**
 * A person, one tap away, wherever a distributor is deciding whether to pay. The site's own argument
 * is that customers want to talk to someone before they buy; distributors paying a setup fee are no
 * different. Renders nothing until NEXT_PUBLIC_SUPPLI_WHATSAPP is set.
 */
export function TeamWhatsApp({
  label = "Message our team on WhatsApp",
  tone = "ink",
  className,
}: {
  label?: string;
  tone?: "ink" | "cream";
  className?: string;
}) {
  if (!teamWhatsAppHref) return null;
  return (
    <a
      href={teamWhatsAppHref}
      target="_blank"
      rel="noopener"
      className={clsx(
        "inline-flex items-center gap-2 text-[0.92rem] font-semibold underline-offset-4 hover:underline",
        tone === "cream" ? "text-cream" : "text-forest",
        className,
      )}
    >
      <WhatsAppIcon className={clsx("h-[1.05rem] w-[1.05rem] shrink-0", tone === "cream" ? "text-sage" : "text-[#1fa855]")} />
      {label}
    </a>
  );
}
