/**
 * Checks the Daraja (M-Pesa Express) setup with a real KES 1 prompt.
 *
 *   npm run daraja:check -- 0712345678   (reads .env.local)
 *
 * It gets a token, sends the prompt to that phone, waits for the PIN, and prints what Safaricom
 * reports. In sandbox (MPESA_ENV unset) no real money moves; in production the shilling goes to
 * your own Paybill or Till.
 */
const {
  MPESA_ENV: mode = "sandbox",
  MPESA_CONSUMER_KEY: key = "",
  MPESA_CONSUMER_SECRET: secret = "",
  MPESA_SHORTCODE: shortcode = "",
  MPESA_PASSKEY: passkey = "",
  MPESA_TRANSACTION_TYPE: kind = "paybill",
  MPESA_TILL_NUMBER: till = "",
} = process.env;

const fail = (m) => {
  console.error(`✗ ${m}`);
  process.exit(1);
};
if (!key || !secret) fail("Set MPESA_CONSUMER_KEY and MPESA_CONSUMER_SECRET (Daraja portal → My Apps).");
if (!/^\d{5,7}$/.test(shortcode)) fail("Set MPESA_SHORTCODE: your Paybill, or a Till's store number (sandbox: 174379).");
if (!passkey) fail("Set MPESA_PASSKEY: the M-Pesa Express passkey Safaricom sent for that shortcode.");
const m = (process.argv[2] ?? "").replace(/[^\d]/g, "").match(/^(?:254|0)?([17]\d{8})$/);
if (!m) fail("Pass the phone to test with, like: npm run daraja:check -- 0712345678");
const phone = `254${m[1]}`;
const base = mode === "production" ? "https://api.safaricom.co.ke" : "https://sandbox.safaricom.co.ke";

const tokenRes = await fetch(`${base}/oauth/v1/generate?grant_type=client_credentials`, {
  headers: { Authorization: `Basic ${Buffer.from(`${key}:${secret}`).toString("base64")}` },
});
const { access_token: token } = await tokenRes.json().catch(() => ({}));
if (!token) fail(`Daraja refused the key and secret (${tokenRes.status}). Check they belong to a ${mode} app.`);
console.log(`✓ Key and secret work (${mode}).`);

const eat = new Date(Date.now() + 3 * 3600_000).toISOString().replace(/[-:T]/g, "").slice(0, 14);
const password = Buffer.from(`${shortcode}${passkey}${eat}`).toString("base64");
const api = async (path, body) => {
  const res = await fetch(`${base}/${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return { status: res.status, body: await res.json().catch(() => ({})) };
};

console.log(`Sending a KES 1 prompt to 0${m[1]}…`);
const start = await api("mpesa/stkpush/v1/processrequest", {
  BusinessShortCode: shortcode,
  Password: password,
  Timestamp: eat,
  TransactionType: kind === "till" ? "CustomerBuyGoodsOnline" : "CustomerPayBillOnline",
  Amount: 1,
  PartyA: phone,
  PartyB: kind === "till" ? till || shortcode : shortcode,
  PhoneNumber: phone,
  CallBackURL: "https://suppliafya.co.ke/api/payments/stk/callback?token=check",
  AccountReference: "SuppliAfya",
  TransactionDesc: "Setup check",
});
if (start.body.ResponseCode !== "0") fail(`Safaricom didn't start the prompt (${start.status}): ${JSON.stringify(start.body)}`);
const id = start.body.CheckoutRequestID;
console.log(`✓ Shortcode and passkey work. Enter your PIN on the phone (${id}).`);

for (let i = 0; i < 24; i++) {
  await new Promise((r) => setTimeout(r, 5000));
  const ts = new Date(Date.now() + 3 * 3600_000).toISOString().replace(/[-:T]/g, "").slice(0, 14);
  const q = await api("mpesa/stkpushquery/v1/query", {
    BusinessShortCode: shortcode,
    Password: Buffer.from(`${shortcode}${passkey}${ts}`).toString("base64"),
    Timestamp: ts,
    CheckoutRequestID: id,
  });
  if (q.body.errorCode) continue; // still processing
  if (q.body.ResultCode === "0") {
    console.log("✓ Paid. M-Pesa is ready for the site.");
    process.exit(0);
  }
  fail(`The prompt ended without paying: ${q.body.ResultDesc ?? JSON.stringify(q.body)}`);
}
fail("No answer from the phone within two minutes.");
