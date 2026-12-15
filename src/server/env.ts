/**
 * Server-side configuration. Everything that differs between local, preview
 * and production lives here, read from environment variables. An empty variable
 * counts as unset (Vercel lets you save a blank value), so defaults use ||.
 */
export const env = {
  databaseUrl: process.env.DATABASE_URL ?? "",
  pgliteDir: process.env.PGLITE_DIR || ".data/pglite",
  isProduction: process.env.NODE_ENV === "production",
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, ""),

  /**
   * Safaricom Daraja (developer.safaricom.co.ke) sends the M-Pesa STK Push, straight from
   * Safaricom. From the Daraja portal: an app's Consumer Key and Secret; the Paybill or Till's
   * shortcode and its M-Pesa Express passkey (emailed by Safaricom when the app goes live).
   * Sandbox for testing: shortcode 174379 with Safaricom's published test passkey.
   */
  daraja: {
    environment: (process.env.MPESA_ENV === "production" ? "production" : "sandbox") as "sandbox" | "production",
    consumerKey: process.env.MPESA_CONSUMER_KEY ?? "",
    consumerSecret: process.env.MPESA_CONSUMER_SECRET ?? "",
    /** The Paybill number, or for a Till the store (head office) number. */
    shortcode: process.env.MPESA_SHORTCODE ?? "",
    passkey: process.env.MPESA_PASSKEY ?? "",
    /** "paybill" (default) or "till". */
    transactionType: (process.env.MPESA_TRANSACTION_TYPE === "till" ? "till" : "paybill") as "paybill" | "till",
    /** For a Till: the till number that receives the money, if different from the shortcode. */
    tillNumber: process.env.MPESA_TILL_NUMBER ?? "",
    /** Optional: the secret in the callback URL. Derived from the credentials if unset. */
    callbackToken: process.env.MPESA_CALLBACK_TOKEN ?? "",
  },

  /** Web push for the morning reminder. Generate with: npx web-push generate-vapid-keys */
  push: {
    publicKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "",
    privateKey: process.env.VAPID_PRIVATE_KEY ?? "",
    subject: process.env.VAPID_SUBJECT || "mailto:hello@suppliafya.co.ke",
  },
  /** Who can open the company dashboard (/admin): comma-separated emails. Empty: nobody. */
  adminEmails: (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean),
  /** Shared with the distributor storefronts (suppli_afya-distributor_template) so they can file orders. */
  storefrontSecret: process.env.STOREFRONT_SECRET ?? "",
  /** Shared secret the scheduler sends to /api/cron/* (Vercel Cron sends it as a Bearer token). */
  cronSecret: process.env.CRON_SECRET ?? "",

  paystack: {
    secretKey: process.env.PAYSTACK_SECRET_KEY ?? "",
  },

  /**
   * Email through Resend (resend.com), from the verified domain suppliafya.co.ke. Without a key,
   * emails aren't sent: outside production they're printed in the server log instead.
   */
  email: {
    resendApiKey: process.env.RESEND_API_KEY ?? "",
    from: process.env.EMAIL_FROM || "Suppli Afya <hello@suppliafya.co.ke>",
    /** Where replies go. Empty means replies go to the From address. */
    replyTo: process.env.EMAIL_REPLY_TO ?? "",
  },

  /**
   * Reminder texts through Africa's Talking (africastalking.com). From the dashboard: the app's
   * username and an API key (Settings → API Key), and the approved sender ID if there is one
   * (without it, texts come from Africa's Talking's shared number). Username "sandbox" uses the
   * sandbox. Without a key, texts aren't sent: outside production they're printed in the log.
   */
  sms: {
    username: process.env.AFRICASTALKING_USERNAME ?? "",
    apiKey: process.env.AFRICASTALKING_API_KEY ?? "",
    senderId: process.env.AFRICASTALKING_SENDER_ID ?? "",
  },

  /**
   * Test payments let the whole journey run without live keys. They're allowed
   * automatically outside production, and in production only when explicitly
   * switched on (for previews). Never enable this on the live site.
   */
  allowTestPayments: process.env.PAYMENTS_ALLOW_TEST === "true" || process.env.NODE_ENV !== "production",
};

export function mpesaConfigured() {
  const d = env.daraja;
  // Sandbox prompts move no money, so the live site never runs on them: a sandbox "payment" there
  // would switch on a real subscription. Previews and local runs may use the sandbox.
  if (d.environment === "sandbox" && process.env.VERCEL_ENV === "production") return false;
  return Boolean(d.consumerKey && d.consumerSecret && /^\d{5,7}$/.test(d.shortcode) && d.passkey);
}

export function paystackConfigured() {
  return Boolean(env.paystack.secretKey);
}

export function smsConfigured() {
  return Boolean(env.sms.username && env.sms.apiKey);
}

export function pushConfigured() {
  return Boolean(env.push.publicKey && env.push.privateKey);
}
