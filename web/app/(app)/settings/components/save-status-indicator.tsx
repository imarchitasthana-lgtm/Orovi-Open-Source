"use client";

import { Check, Loader2, X } from "lucide-react";

import { cn } from "@/lib/utils/cn";

export type SaveStatus = "idle" | "saving" | "saved" | "error";

interface SaveStatusIndicatorProps {
  status: SaveStatus;
  className?: string;
}

const labels: Record<SaveStatus, string> = {
  idle: "",
  saving: "Saving…",
  saved: "Saved",
  error: "Save failed",
};

/**
 * Save status indicator.
 *
 * A micro-component that communicates the current save state for a
 * preference. Uses subtle motion for saving, a check for saved, and
 * an error state for failures. Respects reduced-motion preferences
 * through the global data-attribute utility.
 */
export function SaveStatusIndicator({ status, className }: SaveStatusIndicatorProps) {
  if (status === "idle") return null;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-xs transition-colors",
        status === "saving" && "text-muted-foreground",
        status === "saved" && "text-success",
        status === "error" && "text-destructive",
        className,
      )}
      aria-live="polite"
      aria-atomic="true"
    >
      {status === "saving" && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
      {status === "saved" && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
      {status === "error" && <X className="h-3.5 w-3.5" aria-hidden="true" />}
      {labels[status]}
    </span>
  );
}
