import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

// Allow the exact configured service origins, including a local production
// preview. Parse URLs so paths or query strings cannot become CSP directives.
const serviceUrls = [
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? (isDev ? "http://127.0.0.1:54321" : undefined),
  process.env.NEXT_PUBLIC_HUB_URL ?? (isDev ? "http://localhost:8000" : undefined),
];
const configuredConnectSources = [...new Set(serviceUrls.flatMap((value) => {
  if (!value) return [];
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) ? [url.origin] : [];
  } catch {
    return [];
  }
}))].map((origin) => ` ${origin}`).join("");

/**
 * Orovi web app — Next.js 15 App Router configuration.
 *
 * Notes:
 * - The hub FastAPI backend is the single source of truth; this app
 *   speaks to `/api/v1/*` either directly in production (same deployment)
 *   or via the `HUB_INTERNAL_URL` rewrite below during development.
 * - React strict mode is enabled to surface double-invocation bugs
 *   early. This is safe across React 19's concurrent renderer.
 * - `output: "standalone"` produces a self-contained build so a
 *   tablet kiosk can ship the bundle without a Node.js runtime.
 * - Image domains are intentionally explicit so untrusted URLs can't
 *   be optimised through the Next image pipeline.
 */
const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  output: "standalone",
  // Keep production builds unblocked while the standalone lint job
  // reports the existing UI debt separately (`npm run lint`).
  eslint: {
    ignoreDuringBuilds: true,
  },
  typedRoutes: true,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "your-project.supabase.co" },
      { protocol: "https", hostname: "*.supabase.co" },
    ],
  },
  async rewrites() {
    const rewrites: { source: string; destination: string }[] = [];
    // Hub: proxy /api/v1/* (and the bare /health probe) to the FastAPI
    // backend so the browser only ever talks to this app's origin.
    // The marketing waitlist uses its own validated Next route.
    const hub = process.env.HUB_INTERNAL_URL;
    if (hub && hub.length > 0) {
      rewrites.push(
        { source: "/api/v1/:path*", destination: `${hub}/api/v1/:path*` },
        { source: "/health", destination: `${hub}/health` },
      );
    }
    // Supabase: proxy /supabase/* (GoTrue, PostgREST, Storage, Realtime)
    // to the local stack when the client is pointed at the rewrite
    // origin. Keeps local development single-origin — no CORS, no CSP
    // exceptions, and it works inside sandboxed browser previews.
    const supabase = process.env.SUPABASE_INTERNAL_URL;
    if (supabase && supabase.length > 0) {
      rewrites.push({ source: "/supabase/:path*", destination: `${supabase}/:path*` });
    }
    return rewrites;
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          {
            key: "Content-Security-Policy",
            value:
              "default-src 'self'; " +
              "script-src 'self' 'unsafe-inline' 'unsafe-eval'; " +
              "style-src 'self' 'unsafe-inline'; " +
              "img-src 'self' data: https: blob:; " +
              "font-src 'self'; " +
              `connect-src 'self' https://*.supabase.co${configuredConnectSources}; ` +
              "frame-ancestors 'none'; " +
              "base-uri 'self'; " +
              "form-action 'self';",
          },
        ],
      },
    ];
  },
};

export default config;
