# Security: the standing brief

Suppli Afya runs two sites: the main app (suppliafya.co.ke: marketing, sign-up, the distributor
portal, payments, the company dashboard) and the distributor storefronts
(kate.suppliafya.co.ke and others, repo `suppli_afya-distributor_template`). This file is the
prompt to hand an engineer or an AI agent before any security review, and the record of what is
already in place. The storefront repo has its own `docs/SECURITY.md`, which points back here.

---

## The prompt

> You are reviewing and hardening Suppli Afya, a Kenyan B2B app that holds distributors'
> accounts, their customers' names, phone numbers and health-check answers, and M-Pesa payment
> records. A breach would expose health information about real people and could move money.
> Treat it with the care of a small bank.
>
> Work through every item below against the code as it is today, not as this file describes it.
> For each one: find the code, try to break it (think like an attacker with a script, a stolen
> phone, a leaked link, a malicious distributor, or a malicious customer), fix what breaks, add a
> test that would have caught it, and record the change in the "In place" list. Never weaken an
> existing protection to make a test pass. Never print, log or commit a secret. Ship every change
> on a preview first, check it on a phone-sized screen on a slow connection, and only then go live.
>
> 1. **Access control (OWASP A01).** Every portal query is scoped to the signed-in workspace
>    (`workspace_id = $1` from the session, never from the request). Every admin action calls
>    `requireAdmin()`. Every id in a URL or form is checked to belong to the caller. Try reading
>    and changing another workspace's customers, orders, payments, prospects and settings by
>    changing ids. Try the admin dashboard without an admin session.
> 2. **Authentication.** Passwords: scrypt with a random salt, 8 to 200 characters. Sign-in:
>    limited per email and per connection (`src/server/throttle.ts`), the same answer and the
>    same time for a wrong password and an unknown email. Sessions: 32 random bytes, only the
>    hash stored, cookie `httpOnly`, `secure`, `sameSite=lax`. Resets and admin links: one use,
>    short-lived, hashed, limited. A reset signs the account out everywhere. Try brute force,
>    credential stuffing, session fixation, token reuse, and emails that reveal who has an account.
> 3. **Injection (A05).** All SQL goes through parameters (`$1`), never string building with
>    request data. Check every `d.query(` for template literals that include input. HTML from
>    data is never set with `dangerouslySetInnerHTML` (the only uses are QR SVGs we generate and
>    JSON-LD). CSV exports escape formulas.
> 4. **Payments.** The amount is always the server's, never the browser's. Safaricom callbacks
>    carry a secret token and every success is re-checked with Daraja's status query. Paystack
>    webhooks are signature-checked. A payment can only be marked paid once. Try a replayed
>    callback, a forged callback, a smaller amount, and a callback for someone else's payment.
> 5. **Server-to-server.** The storefront files orders with `STOREFRONT_SECRET`; the cron jobs
>    need `CRON_SECRET`. Both are compared in constant time. The storefront re-prices every order
>    from its own price list; prices from the browser are never trusted.
> 6. **Abuse and load.** Every public endpoint and form has a limit: sign-in, sign-up, resets,
>    admin links, leads (per connection and per workspace), storefront orders and leads. Bodies
>    are size-capped before parsing. The Vercel Firewall carries the hard limits across instances
>    (see "Dashboard settings" below). Try a script that sends a thousand of each.
> 7. **Browser protections (A02).** Every response carries the headers in `next.config.ts`: a
>    Content Security Policy (only this site's own scripts, styles, images and fonts; no framing),
>    HSTS, `X-Frame-Options: DENY`, `nosniff`, a strict referrer policy, and a Permissions-Policy
>    that turns off camera, microphone, location and payment APIs. Check them with
>    `curl -sI https://suppliafya.co.ke/` after every deploy. If a new feature needs another
>    origin, add exactly that origin, never a wildcard.
> 8. **Supply chain (A03).** Run `npm audit --omit=dev` and fix high and critical findings.
>    Dependencies are pinned in `package-lock.json`; `npm ci` in CI. Add no package for
>    something a few lines can do. The storefront's engine is a pinned copy (`engine.lock.json`).
> 9. **Secrets.** Only in Vercel's environment variables, marked Sensitive. Never in the repo,
>    the browser bundle (`NEXT_PUBLIC_` is public), logs or error messages. Rotate any secret that
>    was ever pasted into a chat, a ticket or a commit.
> 10. **Data protection (Kenya DPA 2019).** Health answers are only shared when the customer taps
>     Send. Collect the least, keep it no longer than needed, and let a customer's data be
>     deleted on request. The database tables all have row-level security on, so Supabase's
>     public API can read nothing (`src/server/schema.test.ts` checks).
> 11. **Errors (A10).** No stack trace, query or secret reaches the browser. A failed external
>     call (Daraja, Paystack, Resend, SMS) never leaves a payment or order half-done: it is
>     retried, or it fails clearly. Malformed bodies get a 400, never a 500.
> 12. **Logging and alerting (A09).** Failed payments, rejected callbacks, throttled sign-ins and
>     server errors show in Vercel's logs. Check `get_runtime_errors` weekly; anything new is a
>     bug to fix.
> 13. **Availability.** Pages are static or cached at the edge where possible; the database pool
>     is small and closes idle connections; every external call has a timeout; long work runs
>     after the response (`after()`). One slow provider must never take the site down.
>
> Finish with: what you tried, what broke, what you fixed (with the tests), and what is left
> that needs a person (a dashboard setting, a legal review, a secret to rotate).

---

## In place (December 2026)

Main app (`suppli_afya`):

- Passwords: scrypt, random salt, 8 to 200 characters (`src/server/auth.ts`).
- Sign-in limited to 8 failures per email and 40 per connection in 15 minutes; a good sign-in
  clears the email's count; an unknown email takes as long as a wrong password
  (`src/app/start/actions.ts`, `src/server/throttle.ts`, tested in `throttle.test.ts`).
- Sign-up limited to 8 accounts per connection an hour; reset requests to 12 per connection an
  hour on top of 3 per account; admin sign-in links to 10 per connection in 15 minutes on top of
  5 per address.
- Health-check leads limited to 60 per connection and 300 per workspace an hour.
- Attempt counts store only hashes of emails and IPs, and are cleared after a day by the
  morning job.
- Sessions, reset links and admin links: random, hashed at rest, one use where it applies.
- M-Pesa callbacks: secret token, re-checked with Daraja, body size-capped. Paystack webhooks:
  signature-checked, malformed bodies refused.
- Security headers on every response (`next.config.ts`); `X-Powered-By` removed.
- Row-level security on every table (tested).

Storefront (`suppli_afya-distributor_template`): see its `docs/SECURITY.md`.

## Dashboard settings (only the account owner can change these)

In Vercel, for **each** project (suppli-afya and suppli-afya-distributor-template):

1. **Firewall → Rules → Add rule → Rate limit.** Path starts with `/api/`, 60 requests per
   minute per IP, then **Deny (429)**. On the Hobby plan this is the one rate-limit rule allowed;
   on Pro add a stricter one for `/login` and `/start` (20 per minute).
2. **Firewall → Bot Protection: on, in Log mode for a week**, then Challenge once the log shows
   no real customers caught. Leave **AI Bots** on Log.
3. **Firewall → OWASP managed ruleset** (Pro and up): on, Log first, then Deny.
4. **Attack Mode** only during an actual attack (1, 6 or 24 hours). It doesn't affect webhooks.
5. **Settings → Environment Variables:** mark `DATABASE_URL`, `STOREFRONT_SECRET`, `CRON_SECRET`,
   the Daraja and Paystack keys, and the Resend and SMS keys as **Sensitive**.
6. **Settings → Deployment Protection:** keep previews protected (Vercel Authentication).
7. **Supabase:** keep the database password long and unique; turn on point-in-time recovery or
   daily backups; leave the Data API locked (the RLS test relies on it).
8. Turn on two-factor sign-in for the Vercel, GitHub, Supabase, Safaricom and domain accounts.

References: OWASP Top 10:2025 (owasp.org/Top10/2025), Vercel Firewall docs
(vercel.com/docs/vercel-firewall), Kenya Data Protection Act 2019.
