import type { Metadata } from "next";

import { SettingsHomeClient } from "./settings-home-client";

/**
 * `/settings/home` — Settings control center.
 *
 * The Settings workspace opens here, not on a sub-category. The
 * home page is a calm dashboard: status overview, registry-driven
 * search, and 8 category cards. Sub-routes (`/settings/profile`,
 * `/settings/appearance`, etc.) still resolve so deep links and
 * the sidebar remain canonical.
 */
export const metadata: Metadata = {
  title: "Settings · Orovi",
  description:
    "Your control center. Personalization, AI, productivity, notifications, privacy, security, and integrations in one premium surface.",
};

export default function SettingsHomePage() {
  return <SettingsHomeClient />;
}
