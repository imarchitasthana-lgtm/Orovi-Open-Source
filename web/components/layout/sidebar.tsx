"use client";

import type { HTMLAttributes, ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

/**
 * `<Sidebar>` — left rail.
 *
 * Two variants:
 *   - `persistent` — always visible on tablet landscape.
 *   - `drawer` — meant to be placed inside a `<Sheet>` on mobile.
 *
 * Width 240 px on tablet; expands to 280 px on desktop. Use the
 * `Header` slot for any account / profile affordance at the
 * top of the rail; `Footer` for sign-out.
 */
export interface SidebarProps extends HTMLAttributes<HTMLDivElement> {
  variant?: "persistent" | "drawer";
  children?: ReactNode;
}

export function Sidebar({ className, variant = "persistent", children, ...rest }: SidebarProps) {
  return (
    <aside
      data-variant={variant}
      className={cn(
        "flex h-full min-h-0 w-[224px] flex-col gap-4 bg-muted p-2 lg:w-[240px]",
        variant === "persistent" && "border-border/60 border-r",
        className,
      )}
      {...rest}
    >
      {children}
    </aside>
  );
}
