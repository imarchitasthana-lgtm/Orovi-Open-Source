/**
 * Orovi — site metadata.
 *
 * Single source of truth for the app's name, tagline, and primary
 * navigation. Used by `app/layout.tsx` (metadata, viewport headers),
 * `app/page.tsx` headers / links, and the SEO surfaces (`sitemap.ts`,
 * `robots.ts`).
 *
 * Navigation entries are intentionally minimal here — feature
 * surfaces are added by their own pages, not this file.
 */
import { appUrl } from "@/config/env";

export const site = {
  name: "Orovi",
  shortName: "Orovi",
  tagline: "Your Personal Growth OS.",
  description:
    "Connect who you want to become with goals, weekly outcomes, daily priorities, and evidence of growth. " +
    "Orovi helps you choose what matters today using your saved context.",
  url: appUrl,
  ogImage: "/og-image.svg",
  locale: "en-US",
  social: {
    instagram: "https://www.instagram.com/archit.10x/",
  },
} as const;
