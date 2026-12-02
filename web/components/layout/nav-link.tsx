"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

/**
 * `<NavLink>` — Next.js client-aware link.
 *
 * Highlights itself when its destination matches the current
 * pathname. Use this in nav lists, breadcrumbs, and tabs so a
 * user with a screen reader hears "Current page" instead of
 * guessing which item they're on.
 *
 * `children` may be a function that receives `{ isActive }` so
 * consumers can render active indicators without duplicating
 * matching logic.
 */
export interface NavLinkProps extends Omit<ComponentProps<typeof Link>, "href" | "children"> {
  href: string;
  exact?: boolean;
  children: ReactNode | ((props: { isActive: boolean }) => ReactNode);
  className?: string;
  activeClassName?: string;
}

export function NavLink({
  href,
  exact = false,
  className,
  activeClassName = "text-foreground",
  children,
  ...rest
}: NavLinkProps) {
  const pathname = usePathname();
  const isActive = exact
    ? pathname === href
    : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      aria-current={isActive ? "page" : undefined}
      className={cn(className, isActive && activeClassName)}
      {...rest}
    >
      {typeof children === "function" ? children({ isActive }) : children}
    </Link>
  );
}
