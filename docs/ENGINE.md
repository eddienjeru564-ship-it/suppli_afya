# The health check engine

`src/engine/` is pure TypeScript: answers in, recommendation out. No React, no network, no
storage. It runs in the browser today and can run on a server unchanged when the portal needs
to store results.

## Files

| File | What it does |
|---|---|
| `questions.ts` | The question flow, in display order, with `showIf` branching |
| `goals.ts` | The 13 goals a customer can rank |
| `flow.ts` | Which questions are visible, validation, option toggling, pruning stale answers |
| `profile.ts` | Turns answers into weighted **signals** (0..1) |
| `catalogue.ts` | BF Suma products: what they are, what they support, safety traits |
| `safety.ts` | Product-level exclusions and cautions; plan-level status |
| `recommend.ts` | Scoring, one product per goal, plan size, add-ons, exclusions |
| `advice.ts` | "Because you said…" fallbacks, habits, see-a-doctor flags, summary |
| `handoff.ts` | The WhatsApp message and the distributor's lead brief |
| `engine.test.ts` | Scenario tests and a 3,000-run fuzz test of safety invariants |

## How a plan is built

1. **Prune.** Answers to questions that are no longer shown are dropped (`pruneAnswers`).
2. **Profile.** Each answer raises one or more signals, e.g. constipation "most weeks" →
   `constipation: 0.8`. Signals from a chosen goal remember that goal; signals from lifestyle
   answers (low vegetables, alcohol) have no goal and count for less.
3. **Weight.** Goal rank sets weight: 1st = 1.0, 2nd = 0.82, 3rd = 0.68. Lifestyle = 0.4.
   A few answers describe a diagnosis or a symptom to have checked (high blood pressure, diabetes or
   borderline sugar, arthritis, fatty liver, prostate or performance trouble, piles). They never raise a
   product. That goal goes to `doctorFirst`, and the condition counts for every other goal too. When the
   customer didn't actually say they have it (borderline sugar), it goes in `treatAs`: the safety rules
   use it, and nobody is ever told it as a fact.
4. **Score.** For each product: sum of `signal × product affinity × weight`. Only signals above 0.5
   count ("now and then" isn't a need, and neither is a normal couple of colds a year). Products that cost
   far more than similar ones (`premium`) are discounted, so a cheaper one that fits about as well leads. Sachets that may contain sugar are discounted for people watching sugar.
5. **Safety.** Every product goes through `checkProduct`. It's either excluded (with a reason
   shown to the customer under "What we left out, and why") or kept with cautions.
6. **Pick.** One headline product per goal, and only if it matches something the customer said with an
   affinity of 0.6 or more (0.8 for a product not listed under that goal). `assemble` tries every
   combination, so the order goals were picked in never costs a match: the main goal comes first, then
   as many goals as possible, then the best fit. Products in the same `group` are never recommended together, and
   neither are two that share an effect we don't double up (`clashes` in `safety.ts`). Products marked
   `assistedOnly` are never picked: the distributor can still sell them.
7. **Size.** `one` → exactly 1 product, no add-ons; `focused` → up to 3; `complete` → up to 4. Strong
   leftovers become "worth considering later" add-ons.
8. **Plan status.** `ready`, `review` (show to a doctor or pharmacist first: any medicine, and most
   conditions) or `clinic-first` (pregnant, breastfeeding or trying: no product plan).
9. **Unmet goals.** `unmet` lists every goal with no product and the real reason: `doctor`,
   `not-needed`, `safety`, `combination` or `no-match`. Nothing is forced to fill a gap.
10. **Extras.** Up to four habits, see-a-doctor notes, a plain summary, and a reference code (`SA-XXXX`).

## Safety rules (summary)

`engine.test.ts` holds the full table ("the safety table"), written out by hand: which products each health
answer leaves out. It fails if a rule or trait changes. Get the pharmacist to agree, then update it.

| Situation | Effect |
|---|---|
| Pregnant, breastfeeding, trying to conceive | No product plan. Clinic first. |
| Shellfish allergy | Exclude glucosamine products and Ez-Xlim (chitosan) |
| Avoids pork / vegetarian | Exclude pork, ArthroXtra (source not confirmed) and every capsule until its shell is confirmed (`shellConfirmed`) |
| Soy allergy | Exclude Detoxilive |
| Caffeine doesn't agree, or poor sleep | Exclude coffees and Relivin Tea |
| Blood thinners, daily painkillers, bleeding disorder, operation coming up | Exclude everything with a `clotting` trait, including glucosamine and reishi |
| Diabetes, borderline sugar, diabetes medicine | Exclude anything that lowers blood sugar |
| High blood pressure or heart disease, or medicine for it | Exclude stimulant, performance and blood pressure products |
| Antidepressants, sleeping pills, ARVs, epilepsy | Exclude ginkgo |
| ARVs, thyroid condition or medicine, antibiotics, TB or malaria treatment, kidney disease | Exclude calcium products |
| Autoimmune condition or cancer treatment | Exclude products that act on the immune system |
| Liver disease or a high liver result | Exclude reishi |
| Any medicine, and most conditions | Whole plan marked for professional review |

Rules read product **traits**, not product ids. Fix a trait in the catalogue and the rules follow.
When an ingredient isn't confirmed, the rules treat it as there.

## What leaves the phone

The plan is worked out on the phone. `whatsappMessage` never names a condition, medicine, allergy or
pregnancy; it says only that something needs checking first. `leadPayload` decides what is sent to the
distributor's workspace: name, age, sex, goals and products. Health answers go only when the customer
ticks the box to share them, and `/api/leads` drops any that arrive without it. Tests check every option.
The Data Protection Act (section 46) limits who may handle health data. See `docs/DECISIONS.md`.

The engine has no prices, on purpose: the app and each storefront must always work out the same plan.
Storefronts add prices and the monthly cost.

## Adding or correcting a product

1. Check it against the official BF Suma Kenya catalogue and the pack label.
2. Fill every field in `catalogue.ts`. Be strict with `traits` (shellfish, pork, soy, caffeine,
   sugar, stimulant, clotting, blood sugar, label warnings for pregnancy). Set `pack` to what the
   box says ("60 capsules") and `supplyDays` from the label dose and pack size; a test checks that a
   box of sachets never "lasts" longer than one a day allows.
3. Write `summary`, `reasons` and `expectation` in plain words. Say what it is and what people use
   it for. **Never** say it treats, cures or prevents a disease.
4. Set `verified: true` only after the line-by-line check.
5. Run `npm test`. The fuzz test will catch a product that breaks a safety invariant.

## Writing rules for anything the customer reads

- Plain English, short sentences, no jargon. Explain ingredients in a few words.
- "Because you said…" reasons tie every product to the customer's own answers.
- Honest timelines: weeks or months, never days, for anything but digestion and coffee.
- Supplements never replace medicine. Say so whenever medicine is involved.
- When unsure, tell them to check with a doctor or pharmacist, and say why.

## Known limits

- The catalogue is unverified (see `docs/DECISIONS.md`).
- Interaction rules are conservative general guidance, not a clinical interaction database.
  Have a pharmacist review `safety.ts` before launch.
- Adults only (18+). BF Suma's Smart Kids range needs its own flow.
- English only. A Swahili version would widen reach; translate carefully, especially safety text.
