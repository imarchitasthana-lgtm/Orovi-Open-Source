import { readdirSync } from "node:fs";
import { join } from "node:path";

import type { MetadataRoute } from "next";

import { site } from "@/config/site";

/**
 * Routes that require authentication or are never meant to be crawled.
 * Everything under the `(app)` route group is derived from the file
 * system below so the list can't drift as new surfaces are added.
 */
const STATIC_DISALLOW = ["/api/", "/login", "/signup", "/onboarding"];

/**
 * Enumerate the authenticated app surfaces at build time. Each
 * directory inside `app/(app)/` is a top-level route of the gated app
 * (dashboard, journal, tasks, goals, …). Layout/chrome files are
 * excluded by only taking directories.
 */
function appRoutes(): string[] {
  try {
    const entries = readdirSync(join(process.cwd(), "app", "(app)"), {
      withFileTypes: true,
    });
    return entries.filter((entry) => entry.isDirectory()).map((entry) => `/${entry.name}`);
  } catch {
    // Build ran outside the web root — fall back to a conservative
    // list rather than silently allowing the app to be crawled.
    return ["/dashboard", "/chat", "/ai", "/journal", "/tasks", "/goals", "/settings"];
  }
}

/**
 * Robots policy: let crawlers index the public marketing surface and
 * blog, block the authenticated app. API routes are never meant to be
 * crawled.
 */
export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Bound private routes: `/privacy` must not also block `/privacy-policy`,
      // and `/ai` must not block `/ai-transparency-policy`.
      disallow: [
        "/api/",
        ...[...STATIC_DISALLOW.filter((route) => route !== "/api/"), ...appRoutes()].flatMap(
          (route) => [`${route}$`, `${route}/`, `${route}?`],
        ),
      ],
    },
    sitemap: `${site.url}/sitemap.xml`,
  };
}
