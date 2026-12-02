"use client";

import type { ComponentPropsWithoutRef, ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

import { ActiveIndicator } from "./active-indicator";
import { NavLink } from "./nav-link";

/**
 * `<NavItem>` — a single item inside a `<NavSection>`.
 *
 * Renders the application-styled `<NavLink>` and automatically
 * renders an `<ActiveIndicator>` when the route is active. Accepts
 * an optional `icon` slot before the label and a `badge` after it.
 */
export interface NavItemProps extends Omit<ComponentPropsWithoutRef<typeof NavLink>, "children"> {
  /** Visible label for the nav item. */
  children: ReactNode;
  /** Optional icon element rendered before the label. */
  icon?: ReactNode;
  /** Optional trailing element (badge, count, etc.). */
  trailing?: ReactNode;
}

export function NavItem({ icon, trailing, children, className, ...rest }: NavItemProps) {
  return (
    <NavLink
      className={cn(
        "group flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-muted-foreground transition-all duration-150 ease-out",
        "hover:bg-accent hover:text-accent-foreground",
        "aria-[current=page]:bg-primary/10 aria-[current=page]:text-primary",
        "active:scale-[0.98]",
        className,
      )}
      {...rest}
    >
      {({ isActive }) => (
        <>
          {icon ? (
            <span
              className={cn(
                "flex h-5 w-5 items-center justify-center transition-colors",
                isActive && "text-primary",
              )}
            >
              {icon}
            </span>
          ) : null}
          <span className="flex-1 truncate">{children}</span>
          {trailing}
          <ActiveIndicator active={isActive} />
        </>
      )}
    </NavLink>
  );
}
