# Suppli Afya: the brain

This is the working definition of the company. Read it before making product, copy or
engineering decisions. It builds on the founder's baseline context (September 2026) and on
what we learned while building the first version.

## What Suppli Afya is

The infrastructure a BF Suma distributor in Kenya needs to sell online without becoming a shop.
Every distributor gets their own page at their own link, with a short assessment that helps their
customers find relevant products and then carries the conversation to the distributor on WhatsApp.
Behind the page is a workspace that remembers every customer, so the distributor knows who to
follow up with, who owes them and who is due to reorder.

The journey it serves, and the test every feature must pass:

```
QR code or link → the distributor's page → a short assessment → relevant products
  → WhatsApp → the sale → follow-up → the reorder
```

Or, as a loop: **attract → understand → recommend → connect → sell → follow up → reorder**. If a feature
doesn't help a distributor through that loop, it probably doesn't belong in the core product.

Public line: **Turn curiosity into customers.** The idea behind it: Suppli Afya helps a distributor turn an
interested customer into a better-informed WhatsApp conversation, then keeps the relationship organised so
follow-ups and reorders don't get forgotten.

Within ten seconds on the homepage, a visitor should understand five things: it's for supplement
distributors; they get their own page; customers find relevant products there; customers talk to
the distributor; the distributor tracks and follows up.

It is not a supplement shop, a chatbot, a generic CRM, a payment gateway or a health app. The page
and the assessment are the front door. The workspace (customers, orders, payments, reminders) is
the back half of the story: it keeps the customer after the first sale. The distributor owns the
relationship throughout: their name on the page, their WhatsApp, their customer list.

A normal online shop says "here are dozens of products, pick one". A distributor's page says "tell
me what you're looking for, and I'll help you find where to start", then hands the customer to a
person. That difference is the product.

**Words.** Customers and distributors read "the assessment" and "your page". The code and these
docs still call the engine the health check (`src/engine/`, `/check`); that name is internal.

## Two audiences, two voices

| | Distributor | Customer |
|---|---|---|
| Where they meet us | The website, the portal | The distributor's page and its assessment, via their link or QR card |
| What they want | More orders, less chasing, getting paid, repeat business | Advice that's about them, from someone they can trust |
| Voice | A sharp founder talking to another distributor | A calm, warm, careful guide |
| Pays? | Yes, a monthly subscription | Never pays Suppli Afya |

The marketing site speaks to distributors. The distributor's page speaks to customers. Don't mix
the two: no sales talk in the assessment, no wellness fluff on the site.

## What we took from Vitable, and what we changed

Vitable (Australia) proved that a short, personal quiz followed by a plan that explains *why*
turns browsers into buyers. We copied the mechanics that make that work:

- Sections with calm interstitial screens, one question per screen, auto-advance on taps.
- A ranked goal picker that opens goal-specific follow-ups (multiple goals, not exclusive paths).
- Helper text and "why we ask" lines that build trust and keep people going.
- A results page that feels like a consultation: "because you said…", honest expectations.

What we changed for BF Suma and Kenya:

- **The plan hands off to a person, not a cart.** The last step is WhatsApp to the distributor,
  with answers and plan pre-written and a reference code. The distributor closes.
- **A real safety check.** Pregnancy, medicines (including ARVs and blood thinners),
  conditions, shellfish/soy allergies, pork avoidance (halal), caffeine. Products are left out
  and the customer is told why. Pregnancy means no product plan: clinic first.
- **"How would you like to start?"** BF Suma products cost roughly KES 3,000–25,000 each. Customers pick
  one product, a focused plan or a complete plan; the distributor sees that appetite.
- **Local detail.** Chai with sugar counts as a sugary drink; sukuma and managu are vegetables;
  uji for breakfast; chama meetings and WhatsApp status as distribution channels.
- **Habits that cost nothing.** Every plan includes practical, product-free changes. This is
  the value pillar: people get something useful before anyone asks them to buy.
- **No email capture.** The WhatsApp message *is* the lead. Less friction, more trust.

Vitable questions we dropped: CoQ10 prescription, sperm health, Ayurveda beliefs, cold sores,
paleo, email. They don't map to BF Suma's range or to how people buy here.

## The three pillars, made concrete

**Value.** The customer gets a genuinely useful assessment, plain explanations, honest
timelines, and habits that help without buying anything. The distributor gets a customer who
arrives informed. Value comes first; the sale follows.

**Leverage.** One link or QR card does the first conversation for the distributor, at 9pm, for
fifty people at a chama meeting, while they're busy. The portal turns memory into a list: who
to talk to today, and why. The distributor's effort goes into closing, not chasing.

**Outcome.** We talk about orders, payments and reorders, not features. Internally we measure
outcomes (below). Pricing should be anchored to outcomes too (see "Pricing").

Trust and longevity come from all three: careful advice protects the customer and the
distributor's name, and a customer who trusted the advice is the one who reorders and refers.

## Metrics that matter

For the product, in funnel order:

1. Health check starts per distributor link (is the link being shared?)
2. Completion rate (set a target once the pilot gives us a baseline; watch where people drop off)
3. Completed → WhatsApp sent
4. WhatsApp sent → first order (reported by the distributor in the portal)
5. First order → reorder within 60 days
6. Distributor retention after 90 days, and whether they'd be upset to lose it

Vanity metrics to ignore: page views, number of questions answered, "engagement".

## Pricing

One subscription in `src/config/plans.ts`, set by the founder in November 2026: **KES 6,500 once**
for setup and the first month, **then KES 2,500 a month**. Everything is included: the branded shop,
the assessment and recommendations, the customer app with the morning follow-up list and reorder
tracking, SMS reminders to customers, QR business cards, full setup by our team (shop, products and
prices, cards, moving existing customers in), unlimited customers and priority WhatsApp support.
The setup fee is charged on a workspace's first payment only; every later payment is the monthly fee.
Change prices in one place.

- SMS reminders to customers are built (`src/server/sms/`): the morning job texts a customer three
  days before they're likely to run out, and once three days after an unpaid order. Texts go
  through Africa's Talking, signed with the distributor's name, at most one per customer a morning,
  each with a stop link (`/s/<code>`). Distributors switch each kind on or off in Settings, and per
  customer on the customer page. They need `AFRICASTALKING_USERNAME` and `AFRICASTALKING_API_KEY`
  (and ideally an approved sender ID) before any text goes out.
- No M-Pesa payment requests from distributors to their own customers (founder decision, November
  2026). Customers pay the distributor directly, and the distributor records it against the order.
- The setup fee pays for real work by the team: building the shop and cards and importing customers.
  The welcome email tells new distributors we'll message them on WhatsApp to do it.

- Price so that **one or two extra reorders a month clearly cover it**. With an average order around
  KES 6,500, that is the whole argument.
- Billing is monthly by M-Pesa or card, and **nothing renews automatically**: the distributor pays
  again to renew, and a renewal extends from the end of the current month. There's a 3-day grace
  period after a month ends. Automatic card renewal can come later if distributors want it.
- Consider a **founding rate** locked for the first cohort, in exchange for honest feedback and a case study.
- Consider an **outcome guarantee** for the pilot ("if you don't see X reorders in 60 days, you
  don't pay for month three"). Only offer it once the portal can measure reorders reliably.
- M-Pesa payment requests to a distributor's own customers are on Pro's card but not built yet. They
  need each distributor's own Paybill or Till on Daraja; build them before taking a Pro payment.

## Honest risks

- **Catalogue accuracy.** The product data was compiled from public listings, not the official
  catalogue. Every recommendation depends on it. See `docs/DECISIONS.md`.
- **Health claims.** Resellers online routinely claim BF Suma products "cure" diabetes, cancer or
  erectile dysfunction. We never do. Kenya's Pharmacy and Poisons Board regulates health
  claims, and one bad claim can end a distributor's business. The engine's copy rules exist for this.
- **Sensitive data.** Health answers are sensitive personal data under Kenya's Data Protection Act,
  2019. Before storing real customer data: register with the ODPC, get legal review of the
  privacy notice, collect explicit consent, and keep data minimal.
- **BF Suma's position.** We're independent and must look it: no BF Suma logos or product photos,
  clear disclaimer, no impersonation. Check BF Suma's distributor policy on online tools and
  price communication before scaling. A good relationship with the company would help; a bad one could hurt.
- **M-Pesa reality.** STK Push only works for Till/Paybill holders (we use Safaricom Daraja directly). Many
  distributors are probably paid on personal lines (confirm in the pilot). Manual payment recording must be first-class.
  Collecting money on behalf of distributors would raise licensing questions; avoid it.
- **WhatsApp dependency.** The handoff is a `wa.me` link, which is free and robust. The WhatsApp
  Business API (for templated reminders) costs money per conversation and needs approval; don't
  build the core loop on it.
- **Willingness to pay.** The biggest unknown. The pilot's job is to answer it.

## Roadmap (smallest thing that proves distributors will pay)

**Phase 1: done in this repo.** Marketing site, working health check engine, distributor links
(`/d/<slug>`), QR card, WhatsApp handoff, demo portal views, link previews.

**Phase 2: built.** Public pricing, checkout (account, then an M-Pesa prompt through Safaricom Daraja or card through
Paystack, with retry on failure), five-screen onboarding, and the distributor portal:
- Today: the daily list (new prospects, unpaid orders, reorders due, check-ins, customers gone quiet),
  ordered by the goals the distributor chose in onboarding, each with a WhatsApp message ready to send.
- Prospects fed by completed health checks on the distributor's link (the answers are stored and the
  plan is recomputed on the server).
- Customers (add, import by pasting, notes, history), orders with manual payment recording
  (M-Pesa code), reorder dates from `supplyDays`.
- Settings: link, QR card sheet, profile, plan and billing history.
Sign-in is email and password. Phone OTP can replace or join it once there's an SMS provider.

**Phase 3: next.**
- Automatic renewal for card payers, if asked for.
- Pilot measurement: reorders recorded per distributor per month.

**Phase 4: only if the pilot asks for it.**
- Upline/team views, analytics, subdomains, kids' health check (BF Suma's Smart Kids range),
  Swahili version of the health check.

## Stack

Next.js (App Router), TypeScript, Tailwind CSS v4, Motion. Deploy on Vercel.
Data lives in Postgres (any provider: Supabase, Neon…) via `DATABASE_URL`; without it, an embedded
Postgres (PGlite) in `.data/` runs locally and in tests, with the same SQL. Every query is scoped by
workspace in `src/server/`.
