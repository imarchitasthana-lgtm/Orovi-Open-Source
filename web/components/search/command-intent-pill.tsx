import { Pencil, Sparkles, Zap, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils/cn";

import type { CommandMode } from "@/lib/search";

/**
 * Command intent pill — a tiny mode indicator shown next to the
 * omnibar so the user knows which command shape they've triggered.
 * Pure presentational surface. Never colour-alone — every mode
 * pairs the icon with the verb label.
 */
export function CommandIntentPill({
  mode,
  className,
}: {
  mode: CommandMode;
  className?: string;
}) {
  const spec = INTENT_SPEC[mode];
  if (!spec) return null;
  const Icon = spec.icon;
  return (
    <div
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2 py-1 text-xs font-medium text-foreground",
        className,
      )}
      aria-label={`Mode: ${spec.label}`}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden />
      <span>{spec.label}</span>
    </div>
  );
}

const INTENT_SPEC: Record<CommandMode, { label: string; icon: LucideIcon }> = {
  search: { label: "Searching", icon: Pencil },
  action: { label: "Action", icon: Zap },
  "ai-summarize": { label: "Asking Orovi", icon: Sparkles },
};
