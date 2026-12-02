import type { LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

/**
 * `<SuggestedActionChip>` — one-click CTA used across the AI Home
 * (e.g. "Start a focus session", "Reschedule task", "Ask follow-up").
 *
 * - `href` deep-links when the action is a route (e.g. open the task
 *   detail, jump to journal).
 * - `onClick` handles in-place actions (archive a task, snooze a
 *   reminder) — fires synchronously; the parent handles the side
 *   effect and the chip's own focus ripple stays in sync.
 *
 * The chip's visual sits between a Button (call to action) and a
 * subtle chip (SUGGESTED tone). Uses the existing `--ambient-cool`
 * token on the dark hover so it reads as premium rather than busy.
 */
export interface SuggestedActionChipProps {
  id: string;
  label: string;
  /** Short explanation rendered below the chip ("Suggested because…"). */
  reason?: string;
  icon: LucideIcon;
  variant?: "default" | "secondary" | "ghost";
  href?: string;
  onClick?: () => void;
  className?: string;
}

export function SuggestedActionChip({
  id,
  label,
  reason,
  icon: Icon,
  variant = "secondary",
  href,
  onClick,
  className,
}: SuggestedActionChipProps) {
  const inner = (
    <>
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-aurora text-foreground">
        <Icon aria-hidden="true" className="h-3.5 w-3.5" />
      </span>
      <span className="min-w-0 flex-1 text-left">
        <p
          data-testid={`action-chip-label-${id}`}
          className="truncate text-sm font-medium text-foreground"
        >
          {label}
        </p>
        {reason ? (
          <p
            data-testid={`action-chip-reason-${id}`}
            className="truncate text-[11px] text-muted-foreground"
          >
            {reason}
          </p>
        ) : null}
      </span>
    </>
  );
  if (href) {
    return (
      <Button
        asChild
        variant={variant}
        size="sm"
        iconLabel={label}
        className={cn(
          "h-auto w-full justify-start gap-3 whitespace-normal rounded-2xl border border-border/40 bg-card/40 px-3 py-2 text-left",
          "transition-all motion-safe:hover:-translate-y-0.5 motion-safe:hover:border-primary/40 motion-safe:hover:bg-card/80 motion-reduce:transform-none",
          className,
        )}
      >
        <a href={href}>{inner}</a>
      </Button>
    );
  }
  return (
    <Button
      type="button"
      data-testid={`action-chip-${id}`}
      onClick={onClick}
      variant={variant}
      size="sm"
      iconLabel={label}
      className={cn(
        "h-auto w-full justify-start gap-3 whitespace-normal rounded-2xl border border-border/40 bg-card/40 px-3 py-2 text-left",
        "transition-all motion-safe:hover:-translate-y-0.5 motion-safe:hover:border-primary/40 motion-safe:hover:bg-card/80 motion-reduce:transform-none",
        className,
      )}
    >
      {inner}
    </Button>
  );
}
