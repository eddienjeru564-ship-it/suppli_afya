import { PLAN, kes } from "@/config/plans";

/**
 * The common questions, shared by the FAQ section and the FAQPage structured data search engines read.
 * Each answer leads with yes or no where it can, then a few short sentences (docs/READABILITY.md).
 */
export const FAQ = [
  {
    q: "What is Suppli Afya?",
    a: "A Kenyan business tool for people who sell BF Suma products. You get your own shop and a short assessment that suggests products to each customer. You also get an app that tells you who to follow up with. Our team sets it up for you.",
  },
  {
    q: "Is Suppli Afya part of BF Suma?",
    a: "No. We're an independent business. Your upline, stock and distributor account stay exactly as they are.",
  },
  {
    q: "Do I need to change how I sell?",
    a: "No. You keep selling on WhatsApp. Customers simply arrive knowing what suits them, and you know who to follow up with.",
  },
  {
    q: "Do my customers stay mine?",
    a: "Yes. They message your WhatsApp and buy from you. We never sell or share their details.",
  },
  {
    q: "Can customers still message me directly?",
    a: "Yes. Your page has a WhatsApp button for customers who already know what they want.",
  },
  {
    q: "Is the assessment in Swahili?",
    a: "Not yet. It's in simple English. Once a customer messages you, carry on in whichever language you both prefer.",
  },
  {
    q: "How do my customers pay?",
    a: "They pay you directly, by M-Pesa, cash or however you already work. Suppli Afya never holds your money.",
  },
  {
    q: "Can I stop my subscription?",
    a: "Yes. Nothing renews automatically, so there's nothing to cancel. If you don't renew, your page goes offline three days later. Your customer records stay saved, or we delete them if you ask.",
  },
  {
    q: "What does the setup fee cover?",
    a: `We build your shop, design your QR cards and move your customers in. The ${kes(PLAN.setupFee)} includes your first month. After that it's ${kes(PLAN.monthly)} a month.`,
  },
  {
    q: "Is the assessment medical advice?",
    a: "No. It helps customers choose products and never diagnoses. When someone should see a doctor first, for example in pregnancy, it tells them so.",
  },
  {
    q: "Can I use it from my phone?",
    a: "Yes. Everything works in your phone's browser, and you can install it like an app.",
  },
];
