"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode } from "react";

import {
  useDeviceProfile,
  type DeviceSurfaceProfile,
} from "@/lib/responsive";
import { cn } from "@/lib/utils/cn";

import { MobileBottomNav } from "./mobile-bottom-nav";

/**
 * `NavigationByDevice` — central dispatcher for top/side/bottom
 * navigation. The component reads the current `DeviceSurfaceProfile`
 * and renders the right chrome:
 *
 *   - phone_small + phone_large     → MobileBottomNav
 *   - tablet_portrait               → slim rail (column of icons)
 *   - tablet_landscape / laptop     → sidebar rail
 *   - desktop / ultrawide           → full sidebar with sections
 *
 * Custom override hooks let callers swap a rail or sidebar for a
 * brand-specific layout while keeping the dispatcher logic.
 */
export interface SidebarItem {
  id: string;
  label: string;
  href: string;
  iconKind: "home" | "ai" | "tasks" | "calendar" | "journal" | "knowledge" | "focus" | "automations" | "memory" | "privacy";
}

export interface NavigationByDeviceSlots {
  /** Override the mobile bottom nav entirely. */
  mobileBottom?: ReactNode;
  /** Override the tablet rail (tablet_portrait). */
  tabletRail?: ReactNode;
  /** Override the tablet landscape / laptop sidebar. */
  tabletLandscapeSidebar?: ReactNode;
  /** Override the desktop / ultrawide sidebar. */
  desktopSidebar?: ReactNode;
  /** Items to display in the sidebar rail — used when no override set. */
  items?: SidebarItem[];
}

const ICON_PLACEHOLDER: Record<SidebarItem["iconKind"], string> = {
  home: "Home",
  ai: "AI",
  tasks: "Task",
  calendar: "Cal",
  journal: "Jrn",
  knowledge: "Knw",
  focus: "Foc",
  automations: "Auto",
  memory: "Mem",
  privacy: "Trust",
};

function isActivePath(current: string, href: string): boolean {
  if (!current) return false;
  if (href === "/") return current === "/";
  return current === href || current.startsWith(`${href}/`);
}

function SidebarRail({
  items,
  pathname,
  orientation,
}: {
  items: SidebarItem[];
  pathname: string;
  orientation: "vertical" | "horizontal";
}) {
  return (
    <nav
      aria-label="Sidebar"
      data-testid="sidebar-rail"
      data-orientation={orientation}
      className={cn(
        "border-border bg-card/40",
        orientation === "vertical"
          ? "flex w-16 flex-col gap-1 border-r p-2"
          : "flex w-full flex-row gap-2 border-b p-2 md:hidden",
      )}
    >
      {items.map((item) => (
        <Link
          key={item.id}
          href={item.href}
          aria-current={isActivePath(pathname, item.href) ? "page" : undefined}
          className={cn(
            "grid place-items-center gap-0.5 rounded-md text-[11px] font-medium",
            "transition-colors duration-150",
            "hover:bg-secondary hover:text-foreground",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            orientation === "vertical" ? "px-2 py-2" : "min-w-[64px] px-2 py-1",
            isActivePath(pathname, item.href)
              ? "bg-primary/10 text-primary"
              : "text-muted-foreground",
          )}
        >
          <span className="leading-none">{item.label}</span>
        </Link>
      ))}
    </nav>
  );
}

function DesktopSidebar({
  items,
  pathname,
  surface,
}: {
  items: SidebarItem[];
  pathname: string;
  surface: DeviceSurfaceProfile;
}) {
  const grouped: Record<string, SidebarItem[]> = {};
  const groupMap: Record<SidebarItem["iconKind"], string> = {
    home: "Workspace",
    ai: "Workspace",
    tasks: "Workspace",
    calendar: "Workspace",
    journal: "Workspace",
    knowledge: "Workspace",
    focus: "Workspace",
    automations: "Intelligence",
    memory: "Intelligence",
    privacy: "Privacy",
  };
  for (const item of items) {
    const group = groupMap[item.iconKind] ?? "Other";
    if (!grouped[group]) grouped[group] = [];
    grouped[group].push(item);
  }
  return (
    <aside
      aria-label="Workbook sidebar"
      data-testid="desktop-sidebar"
      data-surface={surface}
      className="hidden w-64 shrink-0 border-r border-border bg-card/40 p-4 lg:block"
    >
      <p className="mb-3 text-xs uppercase tracking-wide text-muted-foreground">Orovi</p>
      <div className="grid gap-4">
        {Object.entries(grouped).map(([group, groupItems]) => (
          <section key={group} aria-label={group}>
            <p className="mb-1.5 text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              {group}
            </p>
            <ul className="grid gap-0.5">
              {groupItems.map((item) => (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    aria-current={isActivePath(pathname, item.href) ? "page" : undefined}
                    className={cn(
                      "block rounded-md px-3 py-2 text-sm transition-colors duration-150",
                      "hover:bg-secondary hover:text-foreground",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      isActivePath(pathname, item.href)
                        ? "bg-primary/10 text-primary"
                        : "text-muted-foreground",
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </aside>
  );
}

/**
 * Main dispatcher.
 */
export function NavigationByDevice({
  slots,
  surface,
}: {
  slots: NavigationByDeviceSlots;
  surface?: DeviceSurfaceProfile;
}) {
  const device = useDeviceProfile();
  const pathname = usePathname() ?? "/";
  const s: DeviceSurfaceProfile =
    surface ?? (device.profile === "mobile" ? "phone_large" : device.profile === "tablet" ? "tablet_landscape" : "desktop");
  const items = slots.items ?? [];

  // Closed-set dispatch — adding a new DeviceSurfaceProfile becomes
  // a compile-time error so the dispatcher stays total.
  switch (s) {
    case "phone_small":
    case "phone_large":
      return <>{slots.mobileBottom ?? <MobileBottomNav />}</>;
    case "tablet_portrait":
      return (
        <>
          {slots.tabletRail ?? (
            <SidebarRail items={items} pathname={pathname} orientation="vertical" />
          )}
        </>
      );
    case "tablet_landscape":
    case "laptop":
      return (
        <>
          {slots.tabletLandscapeSidebar ?? (
            <SidebarRail items={items} pathname={pathname} orientation="vertical" />
          )}
        </>
      );
    case "desktop":
    case "ultrawide":
      return (
        <>
          {slots.desktopSidebar ?? (
            <DesktopSidebar items={items} pathname={pathname} surface={s} />
          )}
        </>
      );
    default: {
      const _e: never = s;
      return _e;
    }
  }
}

export default NavigationByDevice;
