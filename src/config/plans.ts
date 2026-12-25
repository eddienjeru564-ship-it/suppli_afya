/**
 * Suppli Afya pricing. The single source of truth for prices on the site, in checkout, in emails
 * and in the portal.
 *
 * One subscription with everything in it (founder decision, November 2026): a one-time setup fee
 * that covers building the distributor's shop, cards and workspace plus their first month, then a
 * monthly fee. A workspace that has paid before only ever pays the monthly fee again.
 *
 * Only list what the product actually does. Anything not yet built is marked `soon` and shows a
 * "Coming soon" tag wherever it's listed.
 */
export type PlanId = "suppli";

export interface PlanFeature {
  title: string;
  body: string;
  soon?: boolean;
}

export interface FeatureGroup {
  id: "choose" | "follow" | "setup";
  title: string;
  features: PlanFeature[];
}

export interface Plan {
  id: PlanId;
  name: string;
  /** KES, paid once: setup and the first month. */
  setupFee: number;
  /** KES per month, from the second month. */
  monthly: number;
  tagline: string;
  groups: FeatureGroup[];
  /** Enforced limits. null = unlimited. */
  customerLimit: number | null;
  canImport: boolean;
  monthlySummary: boolean;
}

export const PLAN: Plan = {
  id: "suppli",
  name: "Suppli Afya",
  setupFee: 6500,
  monthly: 2500,
  tagline: "Everything you need to sell, follow up and get reorders, set up for you.",
  customerLimit: null,
  canImport: true,
  monthlySummary: true,
  groups: [
    {
      id: "choose",
      title: "Help customers choose",
      features: [
        {
          title: "Personal product suggestions",
          body: "A short assessment matches each customer to products and explains why each one suits them.",
        },
        {
          title: "Your own wellness page",
          body: "Your name and photo at yourname.suppliafya.co.ke, with every product and its price.",
        },
        {
          title: "Orders on your WhatsApp",
          body: "Customers send their choice or basket to your WhatsApp, with their details already written.",
        },
        {
          title: "Personal QR business cards",
          body: "Designed with your name, link and WhatsApp number, ready to print and hand out.",
        },
      ],
    },
    {
      id: "follow",
      title: "Follow up and reorders",
      features: [
        {
          title: "Your customer app",
          body: "Every enquiry and order on your phone, with what each customer was looking for.",
        },
        {
          title: "A follow-up list every morning",
          body: "Who to message today, who still owes you and who is about to run out.",
        },
        {
          title: "Reorder tracking",
          body: "Each customer's pack is tracked, so you ask for the reorder before they buy elsewhere.",
        },
        // Listed ahead of the build, by founder decision (November 2026): it ships before it's relied on.
        {
          title: "SMS reminders to your customers",
          body: "Reorder and payment reminders sent by text, in your name.",
        },
      ],
    },
    {
      id: "setup",
      title: "Set up for you",
      features: [
        {
          title: "Full setup by our team",
          body: "We build your page, add your products and prices, and design your cards.",
        },
        {
          title: "Your existing customers moved in",
          body: "Send us your list in any form and we add every customer to your app.",
        },
        {
          title: "Unlimited customers and enquiries",
          body: "No caps and no upgrades. Your business grows, your price stays the same.",
        },
        {
          title: "Priority WhatsApp support",
          body: "A real person from the Suppli Afya team, on the app you already use.",
        },
      ],
    },
  ],
};

/** Old plan names (starter, growth, pro) and anything unknown all mean the one subscription. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function planFor(id?: string | null): Plan {
  return PLAN;
}

/**
 * The founding offer (founder decision, December 2026): the first 10 distributors to pay get a lower
 * setup fee, which still includes the first month. Checkout counts the spots really taken
 * (server/payments: foundingSpotsLeft), so the 11th distributor is charged the standard fee even if
 * the site still shows the offer. Set `open` to false to take the offer off the site.
 */
export const FOUNDING = { open: true, spots: 10, setupFee: 3500 } as const;

/** What a workspace pays next: the setup fee the first time (founding while spots last), the monthly fee after that. */
export function amountDue(hasPaidBefore: boolean, founding = false): number {
  if (hasPaidBefore) return PLAN.monthly;
  return founding ? FOUNDING.setupFee : PLAN.setupFee;
}

/** What a payment of this amount was for, for receipts and payment history. */
export function paymentLabel(amount: number): string {
  return amount === PLAN.setupFee || amount === FOUNDING.setupFee ? "Setup and first month" : "Monthly subscription";
}

export const kes = (n: number) => `KES ${Math.round(n).toLocaleString("en-KE")}`;

/** "KES 2,500" with a non-breaking space, for "then … a month" lines. */
export const MONTHLY_PRICE = kes(PLAN.monthly).replace(" ", " ");
export const SETUP_PRICE = kes(PLAN.setupFee).replace(" ", " ");
export const FOUNDING_PRICE = kes(FOUNDING.setupFee).replace(" ", "\u00a0");
/** What a founding distributor saves on setup. */
export const FOUNDING_SAVING = kes(PLAN.setupFee - FOUNDING.setupFee).replace(" ", "\u00a0");
