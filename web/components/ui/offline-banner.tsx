"use client";

import { WifiOff } from "lucide-react";

import { useOnline } from "@/hooks/use-online";
import { cn } from "@/lib/utils/cn";

/**
 * `<OfflineBanner>` — global offline indicator.
 *
 * Renders a non-intrusive banner when `navigator.onLine` reports the
 * device is offline. It does not block interaction; it only signals
 * that real-time backend features are unavailable.
 *
 * Phase 10.2 keeps offline write-queue logic out of scope; this
 * component is purely presentational.
 */
export interface OfflineBannerProps {
  className?: string;
}

export function OfflineBanner({ className }: OfflineBannerProps) {
  const online = useOnline();

  if (online) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex items-center justify-center gap-2 border-b border-border/50 bg-warning/10 px-4 py-2 text-sm text-warning",
        className,
      )}
    >
      <WifiOff className="h-4 w-4" aria-hidden="true" />
      <span className="font-medium">You are offline.</span>
      <span className="hidden sm:inline">Some features may be unavailable until you reconnect.</span>
    </div>
  );
}
