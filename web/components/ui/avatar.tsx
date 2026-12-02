"use client";

import { forwardRef, type HTMLAttributes } from "react";

import { cn } from "@/lib/utils/cn";

/**
 * Avatar — initials-only foundation placeholder.
 *
 * Phase 1.2 deliberately ships an initials-only variant; an
 * `<Image>`-backed version ships in Phase 1.3 when Supabase
 * Storage URLs become wired up. The fallback path is what most
 * auth profiles will see anyway because Supabase does not require
 * an avatar upload.
 */
export interface AvatarProps extends HTMLAttributes<HTMLDivElement> {
  name: string;
  size?: "sm" | "md" | "lg";
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0]}${parts[parts.length - 1]![0]}`.toUpperCase();
}

export const Avatar = forwardRef<HTMLDivElement, AvatarProps>(
  ({ className, name, size = "md", ...props }, ref) => (
    <div
      ref={ref}
      role="img"
      aria-label={`Avatar for ${name}`}
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-secondary font-medium text-secondary-foreground",
        size === "sm" && "h-7 w-7 text-xs",
        size === "md" && "h-9 w-9 text-sm",
        size === "lg" && "h-12 w-12 text-base",
        className,
      )}
      {...props}
    >
      {initials(name)}
    </div>
  ),
);
Avatar.displayName = "Avatar";
