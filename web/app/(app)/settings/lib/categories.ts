/**
 * Orovi — Settings category taxonomy.
 *
 * Eight closed-set buckets. Every settings item belongs to exactly
 * one category; every category has at least one item. Adding a new
 * bucket is a compile-time decision (the SettingsCategoryId union)
 * so the registry, sidebar, search, and status grid stay in sync.
 *
 * Icon names are Lucide identifiers — `icons/CATEGORY_ICONS` in the
 * sidebar resolves them. The status key on a category is reserved
 * for future work; today the home dashboard handles status on a
 * dedicated tile grid.
 */

export type SettingsCategoryId =
  | "personalization"
  | "ai"
  | "productivity"
  | "notifications"
  | "privacy_data"
  | "security"
  | "devices_sync"
  | "about_advanced";

export interface SettingsCategory {
  /** Closed-set identifier — drives routable hrefs and search filters. */
  id: SettingsCategoryId;
  /** Visible heading — appears in sidebar, search results, and category cards. */
  label: string;
  /** Two-sentence promise — the value the category delivers to the user. */
  description: string;
  /** Lucide icon name (resolved in the components layer). */
  icon: string;
  /** Ordered registry item ids that make up this category. */
  itemIds: readonly string[];
}

/**
 * The 8-category settings taxonomy. Order is intentional and renders
 * in the sidebar top-to-bottom; do not reorder casually.
 */
export const SETTINGS_CATEGORIES: readonly SettingsCategory[] = [
  {
    id: "personalization",
    label: "Personalization",
    description:
      "Theme, dashboard layout, language, and communication style — make Orovi feel like yours.",
    icon: "Palette",
    itemIds: ["profile", "appearance", "accessibility", "dashboard", "workspaces", "marketplace"],
  },
  {
    id: "ai",
    label: "AI",
    description: "How Orovi sounds, what it remembers, and what it can do for you.",
    icon: "Sparkles",
    itemIds: ["ai", "personality", "ai-memory", "voice", "automations"],
  },
  {
    id: "productivity",
    label: "Productivity",
    description: "Journal preferences and availability of reading settings.",
    icon: "ListTodo",
    itemIds: ["journal", "reading"],
  },
  {
    id: "notifications",
    label: "Notifications",
    description:
      "Notification preferences. Delivery of scheduled reminders is not available in this release.",
    icon: "Bell",
    itemIds: ["notifications"],
  },
  {
    id: "privacy_data",
    label: "Privacy & Data",
    description: "Transparency, ownership, memory, export, and deletion.",
    icon: "ShieldCheck",
    itemIds: ["trust", "privacy", "data-ownership"],
  },
  {
    id: "security",
    label: "Security",
    description: "Sessions, login methods, and authentication posture.",
    icon: "Lock",
    itemIds: ["security", "account"],
  },
  {
    id: "devices_sync",
    label: "Devices & Sync",
    description: "External integrations are not available in this release.",
    icon: "Plug",
    itemIds: ["integrations", "connected-services"],
  },
  {
    id: "about_advanced",
    label: "About & Advanced",
    description: "About Orovi, advanced controls, and resets.",
    icon: "Info",
    itemIds: ["advanced", "about"],
  },
];

/** Lookup by id — undefined for closed-set violations. */
export function getSettingsCategory(id: SettingsCategoryId | string): SettingsCategory | undefined {
  return SETTINGS_CATEGORIES.find((c) => c.id === id);
}
