import type { NextConfig } from "next";

/** Identifies a deploy. The service worker embeds it, so each deploy is a new version to install. */
const APP_VERSION = (process.env.VERCEL_GIT_COMMIT_SHA || process.env.APP_VERSION || Date.now().toString(36)).slice(0, 12);

/**
 * The public address QR codes, share links, link previews and payment callbacks use.
 * NEXT_PUBLIC_SITE_URL wins. On Vercel without it, the deploy's own address: the production
 * domain (a custom domain once one is added) or, for previews, the branch address.
 */
function publicUrl() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL;
  const host =
    process.env.VERCEL_ENV === "production"
      ? process.env.VERCEL_PROJECT_PRODUCTION_URL
      : process.env.VERCEL_BRANCH_URL || process.env.VERCEL_URL;
  return host ? `https://${host}` : undefined;
}
const SITE_URL = publicUrl();

/**
 * Security headers for every response (docs/SECURITY.md):
 * - CSP: pages load scripts, styles, images, fonts and data only from this site. Inline scripts
 *   stay allowed because Next.js streams its own; nothing else is. vercel.live is the preview
 *   toolbar, which only loads on preview deploys. No other site may frame these pages.
 * - No camera, microphone, location or payment APIs: nothing here uses them.
 * - HSTS for the domain and its subdomains (all served over HTTPS by Vercel).
 */
const dev = process.env.NODE_ENV !== "production";
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""} https://vercel.live`,
  "style-src 'self' 'unsafe-inline' https://vercel.live",
  "img-src 'self' data: blob: https://vercel.live https://vercel.com",
  "font-src 'self' data: https://vercel.live https://assets.vercel.com",
  `connect-src 'self' https://vercel.live wss://ws-us3.pusher.com${dev ? " ws:" : ""}`,
  "frame-src https://vercel.live",
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join("; ");
const SECURITY_HEADERS = [
  { key: "Content-Security-Policy", value: CSP },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Database drivers load native/WASM assets at runtime; keep them out of the bundle.
  serverExternalPackages: ["@electric-sql/pglite", "postgres", "web-push"],
  env: { NEXT_PUBLIC_APP_VERSION: APP_VERSION, ...(SITE_URL ? { NEXT_PUBLIC_SITE_URL: SITE_URL } : {}) },
  experimental: {
    // Navigations and saves that fail on a dropped connection wait and retry when it's back.
    useOffline: true,
  },
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
      {
        // Versioned file names (-v1): safe to keep for a year.
        source: "/fonts/:file*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/:path*",
        headers: SECURITY_HEADERS,
      },
    ];
  },
};

export default nextConfig;
