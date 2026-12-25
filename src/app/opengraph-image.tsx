import { FOUNDING, FOUNDING_PRICE, MONTHLY_PRICE, SETUP_PRICE } from "@/config/plans";
import { brandCard, ogSize } from "@/lib/og";

export const alt = "Suppli Afya: helping BF Suma distributors turn customer interest into sales";
export const size = ogSize;
export const contentType = "image/png";

/** The homepage's link preview: the hero headline, set in the same phrases, and the price line. */
export default async function Image() {
  return brandCard({
    headline: ["Helping BF Suma distributors", "turn customer interest", "into sales"],
    marked: "customer interest",
    footer: FOUNDING.open
      ? `First 10: ${FOUNDING_PRICE} setup, then ${MONTHLY_PRICE} a month`
      : `${SETUP_PRICE} setup, then ${MONTHLY_PRICE} a month`,
  });
}
