import { FOUNDING, FOUNDING_PRICE, MONTHLY_PRICE, SETUP_PRICE } from "@/config/plans";
import { brandCard, ogSize } from "@/lib/og";

export const alt = "Suppli Afya: help every customer find the right BF Suma products";
export const size = ogSize;
export const contentType = "image/png";

/** The homepage's link preview: the hero headline, set in the same phrases, and the price line. */
export default async function Image() {
  return brandCard({
    headline: ["Help every customer", "find the right", "BF Suma products"],
    marked: "right",
    footer: FOUNDING.open
      ? `For BF Suma distributors · First 10: ${FOUNDING_PRICE} setup, then ${MONTHLY_PRICE} a month`
      : `For BF Suma distributors · ${SETUP_PRICE} setup, then ${MONTHLY_PRICE} a month`,
  });
}
