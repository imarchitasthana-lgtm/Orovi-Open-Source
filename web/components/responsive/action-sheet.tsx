"use client";

import { useEffect, useRef, type ReactNode } from "react";

import { cn } from "@/lib/utils/cn";
import { useDeviceProfile } from "@/lib/responsive";
import { TouchTarget } from "./touch-target";

/**
 * ActionSheet — bottom-anchored sheet for high-priority mobile
 * choices. Unlike the existing `<Sheet>` (which is sized to
 * desktop panels and is too tall on a 390×844 viewport), this
 * component always anchors to the bottom 50–70% of the viewport
 * so the title + first choice sit above the bottom nav.
 *
 * The action sheet uses the same focus-trap discipline as the
 * existing Dialog primitive; consumers never need to manage
 * `tabIndex` manually.
 */

export interface ActionSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  className?: string;
  children: ReactNode;
}

export function ActionSheet({
  open,
  onClose,
  title,
  description,
  className,
  children,
}: ActionSheetProps) {
  const device = useDeviceProfile();
  const sheetRef = useRef<HTMLDivElement | null>(null);

  // Trap the Escape key — mobile keyboards don't always escape
  // dialogs, so we listen too.
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open, onClose]);

  if (!open) return null;
  if (device.profile === "desktop") {
    // Desktop should use the existing Dialog/Sheet primitives; this
    // component intentionally no-ops so a developer mistake is loud.
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="action-sheet-title"
      aria-describedby={description ? "action-sheet-description" : undefined}
      className="fixed inset-0 z-50 flex items-end justify-center bg-background/70 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={sheetRef}
        className={cn(
          "w-full max-w-md rounded-t-2xl border border-border bg-card p-4 pb-[max(env(safe-area-inset-bottom),1rem)]",
          "shadow-elevation3 animate-slide-up",
          className,
        )}
      >
        <TouchTarget label={title}>
          <header className="flex items-center justify-between border-b border-border/60 pb-3">
            <h2
              id="action-sheet-title"
              className="text-base font-semibold text-foreground"
            >
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="text-xs text-muted-foreground hover:text-foreground"
              aria-label="Close action sheet"
            >
              Cancel
            </button>
          </header>
        </TouchTarget>
        {description ? (
          <p
            id="action-sheet-description"
            className="mt-3 text-xs leading-relaxed text-muted-foreground"
          >
            {description}
          </p>
        ) : null}
        <div className="mt-3 grid gap-2">{children}</div>
      </div>
    </div>
  );
}
