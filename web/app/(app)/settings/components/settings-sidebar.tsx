"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  Bell,
  Home as HomeIcon,
  Info,
  ListTodo,
  Lock,
  Palette,
  Plug,
  ShieldCheck,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils/cn";
import { isPathActive } from "@/config/navigation";

import {
  SETTINGS_CATEGORIES,
  type SettingsCategory,
} from "../lib/categories";
import { itemsForCategory } from "../lib/registry";

const CATEGORY_ICONS: Record<SettingsCategory["icon"], LucideIcon> = {
  Palette,
  Sparkles,
  ListTodo,
  Bell,
  ShieldCheck,
  Lock,
  Plug,
  Info,
};

/**
 * Settings sidebar.
 *
 * Reads from the categories + registry closed set — adding a new
 * category or item shows up here automatically. The first link is
 * `Overview` (the home dashboard); everyday sections follow in
 * declaration order. Developer and reset controls stay out of this rail.
 */
export function SettingsSidebar() {
  const pathname = usePathname() ?? "";

  return (
    <nav
      aria-label="Settings overview"
      data-testid="settings-sidebar"
      className="flex flex-col gap-4 text-sm"
    >
      <Link
        href="/settings/home"
        aria-current={
          isPathActive(pathname, "/settings/home") ? "page" : undefined
        }
        className={cn(
          "flex items-center gap-2 rounded-lg px-3 py-2 font-medium transition-colors",
          isPathActive(pathname, "/settings/home")
            ? "bg-accent text-accent-foreground"
            : "text-foreground hover:bg-accent/60",
        )}
      >
        <HomeIcon className="h-4 w-4" aria-hidden="true" />
        Overview
      </Link>

      <div className="flex flex-col gap-4">
        {SETTINGS_CATEGORIES.filter((cat) => cat.id !== "about_advanced").map((cat) => {
          const Icon = CATEGORY_ICONS[cat.icon] ?? Info;
          const items = itemsForCategory(cat.id);
          return (
            <section
              key={cat.id}
              aria-label={cat.label}
              className="flex flex-col gap-1"
              data-category={cat.id}
            >
              <p
                className="flex items-center gap-2 px-3 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
                aria-hidden="true"
              >
                <Icon className="h-3 w-3" />
                {cat.label}
              </p>
              <ul className="flex flex-col gap-0.5">
                {items.map((it) => {
                  const pathOnly = it.href.split("?")[0] ?? it.href;
                  const active =
                    isPathActive(pathname, pathOnly) ||
                    pathname === it.href;
                  return (
                    <li key={it.id}>
                      <Link
                        href={it.href}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex rounded-md px-3 py-1.5 text-sm transition-colors",
                          active
                            ? "bg-accent text-accent-foreground"
                            : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
                          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        )}
                      >
                        {it.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </nav>
  );
}
