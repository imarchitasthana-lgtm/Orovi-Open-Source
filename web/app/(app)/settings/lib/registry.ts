/**
 * Orovi — Settings registry.
 *
 * Every settings item registers here once with: id, label (visible
 * name), description (one-line promise), href (works without the
 * home dashboard), keywords (for client-side search), and the
 * closed-set category it belongs to. The sidebar, the home
 * category cards, and the search bar all read from this single
 * map. Adding a new setting is a 1-place change.
 */

import { SETTINGS_CATEGORIES, type SettingsCategoryId } from "./categories";

export interface SettingsItem {
  /** Stable identifier — drives keying, search filters, status tiles. */
  id: string;
  /** Visible row label (sidebar + search + card list). */
  label: string;
  /** One-sentence promise — appears in search results and category cards. */
  description: string;
  /** Working route. May carry a query string; `pathname` comparison strips it. */
  href: string;
  /** Closed-set category binding. */
  category: SettingsCategoryId;
  /** Lowercase keyword tokens for client-side search. */
  keywords: readonly string[];
}

/* Raw rows without category — bound at module load. Order matches
 * the natural reading order of the sidebar. */
const RAW_ITEMS: readonly Omit<SettingsItem, "category">[] = [
  // Personalization
  {
    id: "profile",
    label: "Profile",
    description: "Name, photo, timezone, and pronouns.",
    href: "/settings/profile",
    keywords: [
      "profile",
      "name",
      "photo",
      "avatar",
      "user",
      "account-info",
      "timezone",
      "pronouns",
    ],
  },
  {
    id: "appearance",
    label: "Appearance",
    description: "Theme, density, accent color, and font scale.",
    href: "/settings/appearance",
    keywords: [
      "appearance",
      "theme",
      "color",
      "dark",
      "light",
      "high-contrast",
      "density",
      "font",
      "accent",
      "typography",
      "hc",
    ],
  },
  {
    id: "accessibility",
    label: "Accessibility",
    description: "Reduced motion, motion intensity, and text size.",
    href: "/settings/accessibility",
    keywords: [
      "accessibility",
      "a11y",
      "motion",
      "reduced-motion",
      "screen-reader",
      "keyboard",
      "high-contrast",
      "zoom",
      "text-size",
    ],
  },
  {
    id: "dashboard",
    label: "Dashboard customization",
    description: "Choose what shows on your Today view.",
    href: "/dashboard/workspaces",
    keywords: [
      "dashboard",
      "today",
      "widgets",
      "layout",
      "home",
      "panels",
      "workspaces",
      "personalization",
      "widget",
      "customize",
    ],
  },
  {
    id: "workspaces",
    label: "Workspaces",
    description: "Multiple dashboards — Morning, Deep work, Study — and the widgets inside each.",
    href: "/dashboard/workspaces",
    keywords: [
      "workspaces",
      "workspace",
      "personalization",
      "layout",
      "widgets",
      "dashboard",
      "morning",
      "deep-work",
      "study",
      "business",
      "creative",
      "personal-growth",
      "ai-suggest",
      "ai-suggestions",
      "ai-layout",
    ],
  },
  {
    id: "marketplace",
    label: "Marketplace",
    description:
      "External widget installation is not available; built-in widgets can be arranged in dashboard settings.",
    href: "/dashboard/workspaces/marketplace",
    keywords: [
      "marketplace",
      "plugins",
      "plugin",
      "extensions",
      "extension",
      "permissions",
      "fingerprint",
      "fingerprint-plugin",
      "developer",
      "third-party",
    ],
  },

  // AI
  {
    id: "ai",
    label: "AI preferences",
    description: "How Orovi plans, suggests, and decides.",
    href: "/settings/ai",
    keywords: [
      "ai",
      "automation",
      "model",
      "behavior",
      "permissions",
      "initiative",
      "proactive",
      "ask-first",
      "model",
      "local",
      "cloud",
    ],
  },
  {
    id: "personality",
    label: "Personality",
    description: "How Orovi sounds — communication and planning style.",
    href: "/memory/personality",
    keywords: [
      "personality",
      "voice",
      "tone",
      "communication",
      "planning",
      "concise",
      "detailed",
      "analytical",
      "creative",
      "supportive",
      "structured",
      "flexible",
      "minimal",
    ],
  },
  {
    id: "ai-memory",
    label: "AI memory",
    description: "What Orovi remembers about you — and what it can forget.",
    href: "/settings/trust?tab=memory",
    keywords: [
      "ai-memory",
      "memory",
      "remember",
      "recall",
      "feed",
      "context",
      "long-term",
      "transparency",
    ],
  },
  {
    id: "voice",
    label: "Voice (unavailable)",
    description: "Voice actions are not connected in this release; use typed capture.",
    href: "/voice",
    keywords: [
      "voice",
      "voice-ai",
      "speech",
      "transcript",
      "dictate",
      "dictation",
      "mic",
      "microphone",
      "speak",
      "talking",
    ],
  },
  {
    id: "automations",
    label: "Automations (unavailable)",
    description: "Automations are not available in this release.",
    href: "/automation",
    keywords: ["automation", "routine", "trigger", "schedule", "workflow", "template"],
  },

  // Productivity
  {
    id: "journal",
    label: "Journal preferences",
    description: "Prompts, mood capture, and streak options.",
    href: "/settings/journal",
    keywords: ["journal", "reflection", "prompts", "mood", "streak", "writing", "entry"],
  },
  {
    id: "reading",
    label: "Reading (unavailable)",
    description: "The reader and reading synchronization are not available in this release.",
    href: "/settings/reading",
    keywords: ["reading", "highlight", "book", "annotation", "library", "reader"],
  },

  // Notifications
  {
    id: "notifications",
    label: "Notifications",
    description: "External alerts and scheduled reminders are not available; use the in-app inbox.",
    href: "/settings/notifications",
    keywords: [
      "notification",
      "alert",
      "reminder",
      "quiet",
      "hours",
      "briefing",
      "evening",
      "insight",
      "push",
      "email",
    ],
  },

  // Privacy & Data
  {
    id: "trust",
    label: "Trust & Privacy Center",
    description: "Transparency, what Orovi knows, control modes, and permissions.",
    href: "/settings/trust",
    keywords: [
      "trust",
      "transparency",
      "privacy",
      "export",
      "delete",
      "memory",
      "permissions",
      "modes",
      "ownership",
    ],
  },
  {
    id: "privacy",
    label: "Privacy",
    description: "Personal privacy controls.",
    href: "/settings/privacy",
    keywords: ["privacy", "invisible", "incognito", "anonymous"],
  },
  {
    id: "data-ownership",
    label: "Data ownership",
    description:
      "Review deployment storage and export your records. Moving storage per category is unavailable.",
    href: "/settings/data-ownership",
    keywords: [
      "data",
      "ownership",
      "export",
      "backup",
      "download",
      "sync",
      "storage",
      "archive",
      "delete-account",
    ],
  },

  // Security
  {
    id: "security",
    label: "Security",
    description: "Session inventory, remote revocation, password changes, and MFA are unavailable.",
    href: "/settings/security",
    keywords: [
      "security",
      "session",
      "login",
      "auth",
      "two-factor",
      "2fa",
      "password",
      "active-sessions",
    ],
  },
  {
    id: "account",
    label: "Account",
    description: "Plan, billing, and sign-in methods.",
    href: "/settings/account",
    keywords: ["account", "plan", "billing", "subscription", "sign-in", "email", "invoice"],
  },

  // Devices & Sync
  {
    id: "integrations",
    label: "Integrations (unavailable)",
    description: "External provider connections and sync are not available.",
    href: "/settings/integrations",
    keywords: ["integrations", "wearable", "calendar", "feed", "api", "third-party"],
  },
  {
    id: "connected-services",
    label: "Connected services (unavailable)",
    description: "No external services are connected in this release.",
    href: "/settings/connected-services",
    keywords: ["connected", "services", "apps", "permissions", "oauth", "tokens"],
  },

  // About & Advanced
  {
    id: "advanced",
    label: "Advanced",
    description: "Local preferences reset and experimental flags.",
    href: "/settings/advanced",
    keywords: ["advanced", "reset", "experimental", "defaults", "developer", "logs"],
  },
  {
    id: "about",
    label: "About Orovi",
    description: "Version, credits, and what's new.",
    href: "/settings/about",
    keywords: ["about", "version", "credits", "changelog", "whats-new", "licenses"],
  },
];

/* Bind categories at module load. */
const DECLARED: ReadonlyMap<string, SettingsCategoryId> = (() => {
  const map = new Map<string, SettingsCategoryId>();
  for (const cat of SETTINGS_CATEGORIES) {
    for (const itemId of cat.itemIds) {
      map.set(itemId, cat.id);
    }
  }
  return map;
})();

export const SETTINGS_ITEMS: readonly SettingsItem[] = RAW_ITEMS.map((raw) => {
  const category = DECLARED.get(raw.id);
  if (!category) {
    // Surface registry bugs immediately — silent drift is worse.
    throw new Error(`[settings-registry] item '${raw.id}' is not bound to any category`);
  }
  return { ...raw, category };
});

/* ---------------------------------------------------------------- *
 * Lookup helpers
 * ---------------------------------------------------------------- */

export function getSettingsItem(id: string): SettingsItem | undefined {
  return SETTINGS_ITEMS.find((it) => it.id === id);
}

export function itemsForCategory(categoryId: SettingsCategoryId): readonly SettingsItem[] {
  const cat = SETTINGS_CATEGORIES.find((c) => c.id === categoryId);
  if (!cat) return [];
  return cat.itemIds
    .map((id) => SETTINGS_ITEMS.find((it) => it.id === id))
    .filter((it): it is SettingsItem => Boolean(it));
}

/** Validates that every registered item is bound to a category and
 *  that every category declares at least one registered item. */
export function validateRegistry():
  { ok: true } | { ok: false; orphans: string[]; dangling: string[] } {
  const declaredIds = new Set(DECLARED.keys());
  const registeredIds = new Set(SETTINGS_ITEMS.map((it) => it.id));
  const orphans = [...registeredIds].filter((id) => !declaredIds.has(id));
  const dangling = [...declaredIds].filter((id) => !registeredIds.has(id));
  return orphans.length === 0 && dangling.length === 0
    ? { ok: true }
    : { ok: false, orphans, dangling };
}

/* ---------------------------------------------------------------- *
 * Client-side search
 *
 * Relevance: exact-prefix label match (-10) > label substring (-5) >
 * description/keyword substring (-1) > miss (+100 penalty).
 * Returns up to `limit` items, ordered by ascending score.
 * ---------------------------------------------------------------- */

export interface SettingsSearchOptions {
  limit?: number;
}

export function settingsSearch(
  query: string,
  options: SettingsSearchOptions = {},
): readonly SettingsItem[] {
  const limit = options.limit ?? 20;
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return [];
  const terms = trimmed.split(/\s+/).filter(Boolean);

  return SETTINGS_ITEMS.map((it) => {
    const haystack = [it.label, it.description, ...it.keywords].join(" ").toLowerCase();
    let score = 0;
    for (const term of terms) {
      if (it.label.toLowerCase().startsWith(term)) score -= 10;
      else if (it.label.toLowerCase().includes(term)) score -= 5;
      else if (haystack.includes(term)) score -= 1;
      else score += 100;
    }
    return { it, score };
  })
    .filter(({ score }) => score < 100)
    .sort((a, b) => a.score - b.score)
    .slice(0, limit)
    .map(({ it }) => it);
}

/* Re-export categories so consumers can read both via the unified
 * `web/app/(app)/settings/lib` path without an extra import. */
export { SETTINGS_CATEGORIES };
