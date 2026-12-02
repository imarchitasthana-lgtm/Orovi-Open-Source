"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  CheckCircle2,
  Home,
  Sparkles,
  Target,
  Plus,
  Calendar,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils/cn";
import { isPathActive, navigation, type NavigationItem } from "@/config/navigation";

/**
 * `<BottomNav>` — premium mobile navigation bar.
 *
 * Five equally weighted growth destinations. Hidden on tablet and desktop.
 *
 * Accessibility:
 *   - `role="navigation"` (via `<nav>`), `aria-label="Primary"` so
 *     screen readers announce it as primary navigation.
 *   - `aria-current="page"` on the active destination.
 *   - Large touch targets (≥ 56dp tall) so the bar passes
 *     Apple HIG and Material Design hit-area guidelines.
 *   - All transitions gated behind `motion-safe:` so reduced-motion
 *     users see no animation.
 *   - Safe-area inset padding (`pb-[env(safe-area-inset-bottom)]`)
 *     so the bar clears iOS home-indicator bars.
 *
 * This component is mobile-only. On viewports ≥ 768px the desktop
 * sidebar handles primary navigation.
 *
 * Destinations are sourced from `web/config/navigation.ts`
 * (`navigation.mobilePrimary`) so the mobile bar stays in lock-step
 * with the canonical IA. Add or drop a destination there and the
 * bar updates automatically — no parallel list to drift.
 */
export interface BottomNavDestination {
  label: string;
  href: string;
  icon: LucideIcon;
  ariaLabel: string;
}

/**
 * Icon + a11y lookup keyed by the canonical route. The route keys
 * mirror `navigation.mobilePrimary[*].href`. Icons stay here so the
 * config layer remains pure data — no React/Lucide dependency.
 *
 * Narrow on purpose: only routes that actually appear in
 * `navigation.mobilePrimary` get an entry. Adding a new mobile
 * destination requires adding a row here AND in the config so the
 * link between intent and visual affordance stays explicit.
 */
const ROUTE_ICONS: Record<string, { icon: LucideIcon; ariaLabel: string }> = {
  "/capture": { icon: Plus, ariaLabel: "Quick capture" },
  "/calendar": { icon: Calendar, ariaLabel: "Calendar" },
  "/dashboard": { icon: Home, ariaLabel: "Today's dashboard" },
  "/tasks": { icon: CheckCircle2, ariaLabel: "Tasks" },
  "/ai": { icon: Sparkles, ariaLabel: "Orovi AI Home" },
  "/goals": { icon: Target, ariaLabel: "Goals" },
  "/growth-graph": { icon: Target, ariaLabel: "Growth Graph" },
  "/areas": { icon: BookOpen, ariaLabel: "Areas" },
  "/progress": { icon: CheckCircle2, ariaLabel: "Progress" },
  "/journal": { icon: BookOpen, ariaLabel: "Journal" },
};

function decorate(item: NavigationItem): BottomNavDestination {
  // Fallback is intentional: a future route missing from
  // ROUTE_ICONS still renders, but with a generic icon and an
  // aria-label prefixed with "Go to" so screen readers don't
  // announce the visible label twice.
  const meta = ROUTE_ICONS[item.href] ?? {
    icon: Home,
    ariaLabel: `Go to ${item.label}`,
  };
  return { label: item.label, href: item.href, ...meta };
}

/** Five destinations in the same order as the desktop navigation. */
export const PRIMARY_DESTINATIONS: readonly BottomNavDestination[] =
  navigation.mobilePrimary.map(decorate);

const AI_INDEX = 4;

export interface BottomNavProps {
  /** Override the destinations (kept narrow so tests stay deterministic). */
  destinations?: readonly BottomNavDestination[];
  className?: string;
}

export function BottomNav({ destinations = PRIMARY_DESTINATIONS, className }: BottomNavProps) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary"
      data-testid="bottom-nav"
      className={cn(
        // Hidden on desktop — `aria-hidden` on md+ is not needed because
        // the entire element isn't rendered into the layout flow on
        // desktop. Tailwind `md:hidden` removes it from the visual
        // stack entirely.
        "fixed inset-x-0 bottom-0 z-40 flex md:hidden",
        // Translucent background with a subtle blur so the bar sits
        // politely above content rather than blocking it.
        "border-t border-border/40 bg-background/85 backdrop-blur-md",
        // Honor iOS safe-area inset so the bar never sits under the
        // home indicator on devices that have one.
        "pb-[env(safe-area-inset-bottom)]",
        className,
      )}
    >
      <ul className="grid w-full grid-cols-5">
        {destinations.map((dest) => {
          const Icon = dest.icon;
          const active = isPathActive(pathname, dest.href);

          return (
            <li key={dest.href} className="flex">
              <Link
                href={dest.href}
                aria-label={dest.ariaLabel}
                aria-current={active ? "page" : undefined}
                data-testid={`bottom-nav-${dest.label.toLowerCase()}`}
                className={cn(
                  // Hit-area: ≥ 56dp tall, full-width per column. Two
                  // stacked children (icon, label) keep the gesture
                  // target generous without visual bloat.
                  "relative flex h-14 min-h-14 w-full flex-col items-center justify-end gap-0.5 pb-2 pt-1",
                  "text-[11px] font-medium uppercase tracking-[0.12em]",
                  "transition-colors duration-200 ease-out",
                  active ? "text-primary" : "text-muted-foreground hover:text-foreground",
                  // Hover + press lift only when motion is allowed.
                  "motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-y-0",
                  "motion-reduce:transform-none",
                )}
              >
                <Icon aria-hidden="true" className="h-5 w-5" />
                <span>{dest.label}</span>
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute left-1/2 top-0 h-1 w-6 -translate-x-1/2 rounded-full bg-primary"
                  />
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export const __testables = {
  PRIMARY_DESTINATIONS,
  AI_INDEX,
};
