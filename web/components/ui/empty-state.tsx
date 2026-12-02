import type { ComponentType, ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

/**
 * Orovi `<EmptyState>` primitive.
 *
 * Used everywhere a list is empty — no tasks, no journal entries,
 * no memories, no notifications. Every list surface in the design
 * bible ships a paired `<EmptyState>` so the user always sees a
 * designed next-action instead of "0 results".
 *
 * Accessibility:
 *   - `role="status"` so screen readers announce on mount.
 *   - `aria-live="polite"` so AT users get the message without
 *     interrupting.
 */
export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: ComponentType<{ className?: string }>;
  action?: ReactNode;
  secondary?: ReactNode;
  className?: string;
}

export function EmptyState({
  title,
  description,
  icon: Icon,
  action,
  secondary,
  className,
}: EmptyStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex flex-col items-center justify-center gap-5 rounded-xl border border-border/60 bg-card/50 px-6 py-12 text-center",
        "calm-fade-in",
        className,
      )}
    >
      {Icon ? (
        <div
          aria-hidden="true"
          className="flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary text-muted-foreground"
        >
          <Icon className="h-6 w-6" />
        </div>
      ) : null}
      <div className="space-y-2">
        <h3 className="text-base font-semibold text-foreground">{title}</h3>
        {description ? <p className="text-sm leading-relaxed text-muted-foreground max-w-sm mx-auto">{description}</p> : null}
      </div>
      {action ? <div className="mt-2">{action}</div> : null}
      {secondary ? <div className="mt-2 text-sm text-muted-foreground">{secondary}</div> : null}
    </div>
  );
}
