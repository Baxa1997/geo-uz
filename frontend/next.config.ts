import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin();

/**
 * The live site's values (ENVIRONMENT.md), used when Vercel builds the site without its project's variables. On
 * 5 Dec 2026, after the account was disabled and settled, the site was built with none of them: its backend calls
 * went to localhost, Vercel answered 404 (DNS_HOSTNAME_RESOLVED_PRIVATE) and nobody could log in. A variable set
 * in Vercel still wins; this computer (no `VERCEL`) keeps its own `.env.local`. None of them is a secret.
 */
const ON_VERCEL = process.env.VERCEL === "1";
const LIVE_SITE = {
  NEXT_PUBLIC_API_URL: "https://geo-api.shopsready.com",
  NEXT_PUBLIC_USE_MOCKS: "true",
  NEXT_PUBLIC_LIVE: "auth,first-run,projects",
};
const publicEnv: Record<string, string> = {};
for (const [key, value] of Object.entries(LIVE_SITE)) {
  const set = process.env[key] ?? (ON_VERCEL ? value : undefined);
  if (set !== undefined) publicEnv[key] = set;
}

/** Where the Python backend is. The browser never calls it directly: see `rewrites` below. */
const BACKEND = publicEnv.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

const nextConfig: NextConfig = {
  // Built into the site's code on the server and in the browser (see LIVE_SITE above)
  env: publicEnv,
  // The browser calls the backend through this site ("/api/backend/…"), so the login cookie belongs to the
  // site the user is on, whatever its domain (a Vercel address today, the product's own later). A cookie set
  // by another site's API is not sent back by browsers.
  rewrites: async () => [{ source: "/api/backend/:path*", destination: `${BACKEND}/:path*` }],
  experimental: {
    // Needed for a custom 404 because the root layout is app/[locale]/layout.tsx
    globalNotFound: true,
  },
};

export default withNextIntl(nextConfig);
