"use client";

import Link from "next/link";
import { NotebookPen, PenLine, Plus, Sparkles, type LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils/cn";

/**
 * `<QuickActions>` — five always-available buttons at the foot of the
 * dashboard. They cover the four most common capture flows plus a
 * dedicated "Ask AI" entry. Internal `href`s go through Next.js Link
 * for prefetch; external chat routing falls back to a flat anchor so
 * it works without a router prefetch.
 *
 * No analytics wiring in this phase — `QuickActions` deliberately
 * keeps its surface area small so a future Cookie Policy banner can
 * gate it without ripple effects.
 */
export interface QuickActionsProps {
  /**
   * Optional callback for "Voice Capture" and "Quick Note" flows
   * that still want to render an explicit UI affordance in the chat
   * composer. When omitted, they fall back to standard anchor links.
   */
  onComposerPreset?: (preset: "voice" | "note" | "ask") => void;
  className?: string;
}

interface ActionItem {
  id: "new-task" | "journal" | "voice" | "quick-note" | "ask-ai";
  label: string;
  description: string;
  icon: LucideIcon;
  href: string;
  variant?: "default" | "secondary";
  ariaLabel: string;
  onClick?: () => void;
}

export function QuickActions({ onComposerPreset, className }: QuickActionsProps) {
  const actions: ActionItem[] = [
    {
      id: "new-task",
      label: "New task",
      description: "Capture a priority in two lines",
      icon: Plus,
      href: "/tasks?new=1",
      variant: "default",
      ariaLabel: "Capture a new task",
    },
    {
      id: "journal",
      label: "Journal",
      description: "Write today's reflection",
      icon: PenLine,
      href: "/journal",
      variant: "secondary",
      ariaLabel: "Open the journal for today",
    },
    {
      id: "quick-note",
      label: "Quick note",
      description: "Save something to revisit",
      icon: NotebookPen,
      href: "/capture",
      variant: "secondary",
      ariaLabel: "Save a quick note",
      onClick: onComposerPreset ? () => onComposerPreset("note") : undefined,
    },
    {
      id: "ask-ai",
      label: "Ask AI",
      description: "Open a threaded conversation",
      icon: Sparkles,
      href: "/chat",
      variant: "secondary",
      ariaLabel: "Open a conversation with the AI",
      onClick: onComposerPreset ? () => onComposerPreset("ask") : undefined,
    },
  ];

  return (
    <Card
      data-testid="quick-actions"
      className={cn(
        "border-border/40 bg-card/60 surface-premium relative overflow-hidden p-5",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="bg-atmosphere-cool pointer-events-none absolute inset-x-0 top-0 -z-10 h-32 opacity-50"
      />
      <div className="relative z-10 space-y-4">
        <div className="flex items-end justify-between gap-3">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">
              Quick actions
            </p>
            <p className="text-sm text-muted-foreground">
              One tap to capture a thought, a priority, or a conversation.
            </p>
          </div>
        </div>
        <ul className="grid gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {actions.map((action) => {
            const Icon = action.icon;
            const clickable = action.onClick;
            if (clickable) {
              return (
                <li key={action.id}>
                  <button
                    type="button"
                    onClick={clickable}
                    aria-label={action.ariaLabel}
                    className={cn(
                      "border-border/40 bg-card/40 group flex w-full items-start gap-3 rounded-2xl border p-4 text-left",
                      "motion-safe:hover:border-primary/40 motion-safe:hover:bg-card/80 transition-all motion-safe:hover:-translate-y-0.5",
                      "motion-reduce:transform-none",
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                        action.variant === "default"
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-foreground",
                      )}
                    >
                      <Icon aria-hidden="true" className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1 space-y-0.5">
                      <span className="block text-sm font-semibold text-foreground">
                        {action.label}
                      </span>
                      <span className="block truncate text-[11px] text-muted-foreground">
                        {action.description}
                      </span>
                    </span>
                  </button>
                </li>
              );
            }
            return (
              <li key={action.id}>
                <Button
                  asChild
                  size="default"
                  variant={action.variant ?? "secondary"}
                  iconLabel={action.ariaLabel}
                  className={cn(
                    "w-full justify-start gap-3 px-4 py-3",
                    "motion-safe:hover:-translate-y-0.5 motion-reduce:transform-none",
                  )}
                >
                  <Link href={action.href}>
                    <span
                      className={cn(
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                        action.variant === "default"
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-foreground",
                      )}
                    >
                      <Icon aria-hidden="true" className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1 space-y-0.5">
                      <span className="block text-sm font-semibold text-foreground">
                        {action.label}
                      </span>
                      <span className="block truncate text-[11px] text-muted-foreground">
                        {action.description}
                      </span>
                    </span>
                  </Link>
                </Button>
              </li>
            );
          })}
        </ul>
      </div>
    </Card>
  );
}
