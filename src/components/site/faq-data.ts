import { FOUNDING, PLAN, kes } from "@/config/plans";

/** The price answer, which follows the founding offer while it's open. */
const PRICE = FOUNDING.open
  ? `For our first ${FOUNDING.spots} founding distributors, setup is ${kes(FOUNDING.setupFee)} instead of ${kes(PLAN.setupFee)}. It includes your first month. Then it's ${kes(PLAN.monthly)} a month.`
  : `Setup is ${kes(PLAN.setupFee)} once, and it includes your first month. Then it's ${kes(PLAN.monthly)} a month.`;

/**
 * The common questions, shared by the FAQ section and the FAQPage structured data search engines read.
 * Each answer leads with yes or no where it can, then a few short sentences (docs/READABILITY.md).
 * Ordered by what a distributor asks first: what it is, whether they can manage it, how it works,
 * then money, then trust.
 */
export const FAQ = [
  {
    q: "What is Suppli Afya?",
    a: "Your own wellness page. Customers answer a few questions, see which products suit them and why, then WhatsApp you. An app shows you who to follow up with.",
  },
  {
    q: "Do I need any technical skills?",
    a: "No. Our team sets everything up for you. If you can use WhatsApp, you can use Suppli Afya.",
  },
  {
    q: "How do customers get their suggestions?",
    a: "They spend about three minutes answering questions on your page: their goals, habits, medicines and diet. It then matches them to BF Suma products and explains each one.",
  },
  {
    q: "What happens after a customer enquires?",
    a: "Their message reaches your WhatsApp with their name, goals and suggested products. They're also saved in your app, so you know when to follow up.",
  },
  {
    q: "Is the assessment medical advice?",
    a: "No. It helps customers choose products and never diagnoses. When someone should see a doctor first, for example in pregnancy, it tells them so.",
  },
  {
    q: "How much does it cost?",
    a: PRICE,
  },
  {
    q: "How does renewal work?",
    a: "You renew each month by M-Pesa. Nothing is taken automatically. If you stop, your page goes offline three days later. We keep your records, or delete them if you ask.",
  },
  {
    q: "How do my customers pay?",
    a: "They pay you directly, by M-Pesa, cash or however you already work. Suppli Afya never holds your money.",
  },
  {
    q: "Do my customers stay mine?",
    a: "Yes. They message your WhatsApp and buy from you. We never sell or share their details.",
  },
  {
    q: "Is Suppli Afya part of BF Suma?",
    a: "No. We're an independent business. Your upline, stock and distributor account stay exactly as they are.",
  },
  {
    q: "Is the assessment in Swahili?",
    a: "Not yet. It's in simple English. Once a customer messages you, carry on in whichever language you both prefer.",
  },
  {
    q: "Can I use it from my phone?",
    a: "Yes. Everything works in your phone's browser, and you can install it like an app.",
  },
];
