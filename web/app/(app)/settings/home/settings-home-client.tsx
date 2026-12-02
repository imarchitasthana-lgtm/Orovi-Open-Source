"use client";

import { Sparkles } from "lucide-react";
import { SETTINGS_CATEGORIES } from "../lib/categories";
import { SettingsCategoryCard } from "../components/settings-category-card";
import { SettingsSearchBar } from "../components/settings-search-bar";

const COMMON_CATEGORY_IDS = [
  "personalization",
  "ai",
  "productivity",
  "notifications",
  "privacy_data",
  "security",
  "devices_sync",
] as const;

/**
 * Settings home — a consumer-first control center.
 *
 * Normal users see the settings they are most likely to need. Developer,
 * reset, experimental, and version controls remain available by direct route
 * for support and power users without competing with everyday choices.
 */
export function SettingsHomeClient() {
  const commonCategories = SETTINGS_CATEGORIES.filter((category) =>
    COMMON_CATEGORY_IDS.includes(category.id as (typeof COMMON_CATEGORY_IDS)[number]),
  );

  return (
    <div className="space-y-8">
      <header className="space-y-3">
        <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-primary">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Control center
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">
          Make Orovi yours.
        </h1>
        <p className="max-w-prose text-sm leading-6 text-muted-foreground">
          The essentials are here. Everything else stays out of your way.
        </p>
      </header>

      <section aria-labelledby="settings-search-heading" className="space-y-3">
        <h2 id="settings-search-heading" className="text-base font-medium text-foreground">
          Find a setting
        </h2>
        <SettingsSearchBar />
        <p className="text-xs text-muted-foreground">
          Try “dark mode”, “AI memory”, “quiet hours”, or “export”.
        </p>
      </section>

      <section aria-labelledby="settings-common-heading" className="space-y-3">
        <div>
          <h2 id="settings-common-heading" className="text-base font-medium text-foreground">
            Everyday settings
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            The controls most people use.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2" data-testid="settings-category-grid">
          {commonCategories.map((category) => (
            <SettingsCategoryCard key={category.id} category={category} />
          ))}
        </div>
      </section>
    </div>
  );
}
