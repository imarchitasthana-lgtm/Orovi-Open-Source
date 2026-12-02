"use client";

import { useId, useState, type ReactNode } from "react";

import { cn } from "@/lib/utils/cn";
import { ChevronDown } from "lucide-react";

import { Button } from "@/components/ui/button";

/**
 * `<NavGroup>` — a titled, optionally collapsible section of nav links.
 *
 * Use for secondary or extension navigation where the list is long
 * enough to benefit from folding. Primary navigation should stay
 * flat for one-tap access.
 */
export interface NavGroupProps {
  title: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
  className?: string;
  collapsible?: boolean;
}

export function NavGroup({
  title,
  children,
  defaultOpen = true,
  className,
  collapsible = false,
}: NavGroupProps) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();

  return (
    <div className={cn("flex flex-col gap-1", className)}>
      {collapsible ? (
        <Button
          type="button"
          variant="ghost"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-controls={panelId}
          className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground transition-all duration-150 hover:bg-accent hover:text-accent-foreground active:scale-[0.98]"
        >
          {title}
          <ChevronDown
            aria-hidden="true"
            className={cn("h-4 w-4 transition-transform duration-200", open && "rotate-180")}
          />
        </Button>
      ) : (
        <span className="px-3 py-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {title}
        </span>
      )}
      {open ? (
        <div id={panelId} className="flex flex-col gap-1" role="group" aria-label={typeof title === "string" ? title : undefined}>
          {children}
        </div>
      ) : null}
    </div>
  );
}
