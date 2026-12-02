"use client";

import { Sparkles } from "lucide-react";

/**
 * Streaming indicator — shown while Orovi is generating a
 * response. The label describes what Orovi is doing, not the
 * underlying transport.
 */
export function StreamingIndicator({ label = "Orovi is writing…" }: { label?: string }) {
  return (
    <div className="flex items-center gap-2 rounded-full border border-border/40 bg-card/40 px-3 py-1 text-muted-foreground">
      <Sparkles aria-hidden="true" className="h-3.5 w-3.5 text-primary" />
      <span className="text-xs font-medium">{label}</span>
      <span className="h-1 w-1 animate-pulse rounded-full bg-primary" />
      <span className="h-1 w-1 animate-pulse rounded-full bg-primary [animation-delay:120ms]" />
      <span className="h-1 w-1 animate-pulse rounded-full bg-primary [animation-delay:240ms]" />
    </div>
  );
}
