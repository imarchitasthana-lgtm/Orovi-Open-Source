/**
 * Orovi — application navigation configuration.
 *
 * Central, static source of truth for the chrome navigation. Feature
 * pages add their route to `primaryItems`; plugin navigation and
 * workspace navigation are extensibility points for Phase 2.
 *
 * Keeping this as data (not a React context) means:
 *   - Layouts render it directly without a provider.
 *   - Tests can import and assert on the navigation map.
 *   - i18n can replace labels without touching component code.
 */

export interface NavigationItem {
  label: string;
  href: string;
  /** Lucide icon name — imported lazily by the renderer. */
  icon?: string;
  /** Feature flag required to show this item. */
  featureFlag?: string;
  /** Items that should be grouped under this one (future nested nav). */
  items?: NavigationItem[];
  /** A badge label to show next to the item (e.g. "Beta"). */
  badge?: string;
}

export interface NavigationGroups {
  /** Main waypoints the user navigates every day. */
  primary: NavigationItem[];
  /**
   * Subset of `primary` surfaced in the mobile bottom navigation bar.
   * Limited to ~5 destinations because the bottom nav is a high-cost
   * surface on small screens. Ordered intentionally — the third
   * index is reserved for AI per product IA, so layout uses it as
   * the visual center.
   */
  mobilePrimary: NavigationItem[];
  /** Lower-frequency tools and configuration. */
  secondary: NavigationItem[];
  /** Extension point for plugins and future workspaces. */
  extensions: NavigationItem[];
}

export const navigation: NavigationGroups = {
  primary: [
    { label: "Today", href: "/dashboard" },
    { label: "Growth Graph", href: "/growth-graph" },
    { label: "Areas", href: "/areas" },
    { label: "Progress", href: "/progress" },
    { label: "Orovi AI", href: "/ai" },
  ],
  mobilePrimary: [
    { label: "Today", href: "/dashboard" },
    { label: "Growth Graph", href: "/growth-graph" },
    { label: "Areas", href: "/areas" },
    { label: "Progress", href: "/progress" },
    { label: "Orovi AI", href: "/ai" },
  ],
  secondary: [
    { label: "Weekly plan", href: "/weekly" },
    { label: "Tasks", href: "/tasks" },
    { label: "Capture", href: "/capture" },
    { label: "Calendar", href: "/calendar" },
    { label: "Journal", href: "/journal" },
    { label: "Notes", href: "/notes" },
    { label: "Feedback", href: "/feedback-lab" },
    { label: "Goals", href: "/goals" },
    { label: "Focus", href: "/focus" },
    { label: "Privacy", href: "/privacy" },
    { label: "Insights", href: "/statistics" },
    { label: "Getting started", href: "/getting-started" },
    { label: "Settings", href: "/settings" },
    { label: "Help", href: "/support" },
  ],
  extensions: [],
};

/**
 * 2-arg predicate for surfaces that ask "would this route be active
 * here?" without an item shape (mobile bottom nav, breadcrumbs,
 * command palette highlights).
 *
 * Null-safe: a null pathname is never a match.
 * Empty-href safe: an empty href would otherwise reduce to
 * `pathname.startsWith("/")`, which matches every URL — every
 * tile would light as active. Reject it.
 */
export function isPathActive(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  if (href === "") return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Helper to decide if an item is currently active under a pathname.
 * Delegates the common-shape case to `isPathActive` so the predicate
 * logic lives in exactly one place — no parallel/fake-item helpers.
 */
export function isNavigationItemActive(
  item: NavigationItem,
  pathname: string,
  exact = false,
): boolean {
  if (exact) return item.href === pathname;
  if (item.items && item.items.length > 0) {
    return (
      isPathActive(pathname, item.href) ||
      item.items.some((child) => isNavigationItemActive(child, pathname, exact))
    );
  }
  return isPathActive(pathname, item.href);
}
