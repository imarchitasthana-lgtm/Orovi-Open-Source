"use client";

import { AlertCircle } from "lucide-react";

import { Button } from "@/components/ui/button";

/**
 * `<WidgetError>` — localized inline error state with an optional retry.
 *
 * Used inside cards, lists, and widgets when a single data source fails.
 * Keeps the rest of the UI usable while surfacing a recoverable error.
 */
export interface WidgetErrorProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
}

export function WidgetError({ title = "Couldn't load", message, onRetry }: WidgetErrorProps) {
  return (
    <div
      role="alert"
      aria-live="polite"
      className="flex flex-col gap-3 rounded-lg border border-destructive/20 bg-destructive/10 p-4"
    >
      <div className="flex items-start gap-3">
        <AlertCircle aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
        <div className="space-y-1">
          <p className="text-sm font-medium text-destructive">{title}</p>
          {message ? <p className="text-xs text-destructive/80">{message}</p> : null}
        </div>
      </div>
      {onRetry ? (
        <Button variant="outline" size="sm" onClick={onRetry} className="self-start">
          Retry
        </Button>
      ) : null}
    </div>
  );
}
