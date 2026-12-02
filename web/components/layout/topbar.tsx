import type { HTMLAttributes, ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

/**
 * `<Topbar>` — 64 px sticky header band.
 *
 * Slots:
 *   `<Topbar.Brand>` — leftmost brand / logo
 *   `<Topbar.Center>` — breadcrumbs or section title (centered when
 *     present, otherwise the left cluster pushes to the start)
 *   `<Topbar.Trail>` — utilities, account, notifications (right)
 *
 * Uses Compound Component style so each piece slots into an
 * Inline without ad-hoc prop wiring.
 */
export type TopbarProps = HTMLAttributes<HTMLElement>;

interface TopbarSlotProps {
  children: ReactNode;
  className?: string;
}

interface TopbarComponent {
  (props: TopbarProps): ReactNode;
  Brand: (props: TopbarSlotProps) => ReactNode;
  Slot: (props: TopbarSlotProps) => ReactNode;
}

function TopbarSlot({ className, ...rest }: TopbarSlotProps) {
  return <div className={cn("flex items-center gap-3", className)} {...rest} />;
}

function TopbarBrand({ children, className }: TopbarSlotProps) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-1 items-center gap-2 font-semibold text-foreground",
        className,
      )}
    >
      {children}
    </div>
  );
}

function TopbarRoot({ className, ...rest }: TopbarProps) {
  return (
    <header
      className={cn(
        "bg-background/95 sticky top-0 z-30 flex h-16 items-center gap-4 border-b border-border px-4 backdrop-blur",
        "supports-[backdrop-filter]:bg-background/60",
        className,
      )}
      {...rest}
    />
  );
}

export const Topbar = TopbarRoot as TopbarComponent;
Topbar.Brand = TopbarBrand;
Topbar.Slot = TopbarSlot;
