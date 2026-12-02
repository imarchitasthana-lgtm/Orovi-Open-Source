"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CheckSquare,
  Home,
  Plus,
  Sparkles,
  User,
  type LucideIcon,
} from "lucide-react";

import {
  MOBILE_NAV_DESTINATIONS,
  useDeviceProfile,
  type MobileNavIconKind,
} from "@/lib/responsive";
import { cn } from "@/lib/utils/cn";

/**
 * MobileBottomNav — the only bottom navigation on phones. Five
 * destinations: Home / AI / Tasks / Capture / Profile.
 *
 * Note: the existing `components/layout/bottom-nav.tsx` mirrors
 * `navigation.primary` and renders more than five slots; this
 * component is the curated 5-item set the design system asks for.
 * The shell renders this in place of the old nav, so the user
 * never sees both at once.
 */

const ICON_MAP: Record<MobileNavIconKind, LucideIcon> = {
  home: Home,
  spark: Sparkles,
  check: CheckSquare,
  plus: Plus,
  user: User,
};

function isActive(currentPath: string, href: string): boolean {
  if (href === "/") return currentPath === "/";
  return currentPath === href || currentPath.startsWith(`${href}/`);
}

export function MobileBottomNav() {
  const device = useDeviceProfile();
  const pathname = usePathname() ?? "/";

  if (device.profile !== "mobile") return null;

  return (
    <nav
      aria-label="Mobile"
      data-testid="mobile-bottom-nav"
      className={cn(
        "fixed inset-x-0 bottom-0 z-50 flex items-stretch border-t border-border bg-card",
        "pb-[max(env(safe-area-inset-bottom),0.5rem)]",
        "shadow-elevation2",
        "md:hidden",
      )}
    >
      {MOBILE_NAV_DESTINATIONS.map((dest) => {
        const Icon = ICON_MAP[dest.iconKind];
        const active = isActive(pathname, dest.href);
        const isAction = dest.isAction === true;

        const baseButton = (
          <Link
            href={dest.href}
            aria-current={active ? "page" : undefined}
            aria-label={dest.label}
            className={cn(
              "relative flex flex-1 flex-col items-center justify-center gap-0.5",
              "px-2 py-2 text-[11px] font-medium",
              "transition-colors duration-150",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              active
                ? "text-primary"
                : "text-muted-foreground hover:text-foreground",
              isAction && "text-foreground",
            )}
          >
            {isAction ? (
              <span
                className={cn(
                  "-mt-6 flex h-12 w-12 items-center justify-center rounded-full",
                  "bg-primary text-primary-foreground shadow-elevation2",
                  "transition-transform active:scale-95",
                )}
                aria-hidden="true"
              >
                <Icon className="h-5 w-5" />
              </span>
            ) : (
              <Icon className="h-5 w-5" aria-hidden="true" />
            )}
            <span className={cn(isAction && "sr-only")}>{dest.label}</span>
          </Link>
        );

        return <div key={dest.id} className="flex-1">{baseButton}</div>;
      })}
    </nav>
  );
}

export default MobileBottomNav;
