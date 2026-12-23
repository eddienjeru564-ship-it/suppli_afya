# Conversion audit: suppliafya.co.ke (23 December 2026)

Goal: the most paying distributors from the visitors we already get. Audited live, desktop and
375px mobile, homepage → /start → /guides → kate.suppliafya.co.ke.

## The standard

A page that sells a KES 6,500 up-front subscription to Kenyan BF Suma distributors must pass all
eight. Each comes from well-replicated findings, not taste.

| # | Test | Why it holds |
|---|---|---|
| 1 | **Clear in 5 seconds**: who it's for, what they get, what it costs | Most visitors decide to stay or go in the first 10–20 seconds (Nielsen Norman Group) |
| 2 | **First screen visible in under 2.5s** on a mid-range Android on 3G/4G | Google Core Web Vitals; bounce rises about a third going from 1s to 3s (Google/SOASTA) |
| 3 | **A person is one tap away** before paying | High-ticket, trust-led buying in Kenya runs on WhatsApp. It's the site's own thesis |
| 4 | **The risk of the first payment is taken away** | Loss aversion: a guarantee lifts conversion when the price is paid up front (Kahneman; Hormozi's offer framework) |
| 5 | **Proof from people like me** | Social proof is the strongest persuasion lever when buyers are unsure (Cialdini). Real people only |
| 6 | **Price anchored to what it earns** | "One reorder covers the month" beats a feature list (value-based pricing) |
| 7 | **One next step, and the least friction to take it** | Each extra choice or field costs completions (Hick's law; Baymard checkout research) |
| 8 | **Measured** | Without event data no change can be judged, and these recommendations are hypotheses |

## Scorecard (today)

| # | Test | Score | What we found |
|---|---|---|---|
| 1 | Clear in 5s | **Pass** | Headline names the audience; price is under the buttons |
| 2 | First screen fast | **Fail** | LCP 2.7s on a fast connection (TTFB 0.1s). The hero entrance animation is the delay. On mobile the headline was nearly invisible on first paint |
| 3 | A person one tap away | **Fail** | No WhatsApp link, phone or chat to Suppli Afya anywhere on the site or on /start |
| 4 | Risk removed | **Fail** | KES 6,500 is paid before setup, with no guarantee. "No contract" is about leaving, not about the first payment |
| 5 | Proof | **Fail** | None yet (correct: no fake quotes). Kate is a demo |
| 6 | Price anchored | **Weak** | "Under KES 85 a day" anchors on cost, not earnings |
| 7 | One next step | **Weak** | Pricing comes *after* the FAQ, so the setup-fee answer appears before the price. /start asks for email + password before anything else. "Hover to turn it over" shows on phones |
| 8 | Measured | **Fail** | No analytics or events of any kind |

Score: 1 pass, 2 weak, 5 fail.

## Changes, ranked by expected impact

### Tier 1: do these first

1. **"Talk to us on WhatsApp" at every decision point**: hero, pricing card, /start, end of FAQ.
   Pre-filled message ("Hi, I sell BF Suma and I'd like to know more about Suppli Afya").
   For a KES 6,500 buy in this market, expect most early sales to close in a chat, not on the form.
   *Needs: the support number (`NEXT_PUBLIC_SUPPLI_WHATSAPP`, DECISIONS #3).*
2. **Take the risk out of the setup fee.** For example: "If your page isn't live within 3 days, or
   you're not happy after your first month, we refund the setup fee." Show it beside the price and
   on /start. *Needs: founder decision on the terms.*
3. **Founding distributor offer for the first 10** (BRAIN.md already proposes it): a lower setup fee
   or a locked monthly price, in exchange for feedback and a case study. Real scarcity, honestly stated,
   and it produces the proof for test 5. *Needs: founder decision.*
4. **Measure the funnel.** Vercel Web Analytics plus events: demo started, demo finished, "Claim your
   page" clicked, /start reached, account created, payment succeeded, WhatsApp clicked.
5. **Make the hero paint immediately.** No fade on the headline, text and buttons; keep motion for
   below-the-fold sections only. Target LCP under 1.5s.

### Tier 2: solid improvements

6. **Anchor the price to earnings**: "With an average BF Suma order around KES 6,500, one extra reorder
   a month pays for it." Arithmetic, not a claim. (Confirm the average order figure.)
7. **Pricing before the FAQ.** People read objections after they've seen the price.
8. **Ask for the WhatsApp number on /start**, so an abandoned signup can be followed up by a person.
   That's the same loop the product sells.
9. **Touch copy fix**: "Tap to turn it over" on touch screens.
10. **Trim the page.** The SMS section repeats the follow-up section; the 12-item feature list appears
    twice (homepage and /start). Aim for about 30% shorter on mobile.

### Tier 3: worth doing, lower impact

11. One Swahili line in the hero or on the demo.
12. Show the real storefront (kate.suppliafya.co.ke is stronger than the hero's phone mock-up).
    **Check first:** Kate's page shows BF Suma pack photos, which CLAUDE.md lists as a non-negotiable to avoid.

## What we won't do

Fake testimonials, invented numbers, countdown timers, false scarcity, health claims. They might lift
a week's numbers and would cost the trust the business depends on.

## The honest bigger lever

The site converts people who already arrive. The first 10 distributors will most likely come from the
founder in person: BF Suma meetings, upline WhatsApp groups, a team deal for an upline leader.
The site's job is to make those conversations close, which is why #1–#3 matter most.
