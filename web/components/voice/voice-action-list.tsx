"use client";

import { type LucideIcon } from "lucide-react";
import {
  BookOpen,
  CalendarPlus,
  FileText,
  FolderTree,
  Lightbulb,
  LineChart,
  ListTodo,
  MessageSquare,
  Search,
  Sparkles,
  Target,
  TimerReset,
} from "lucide-react";

import { cn } from "@/lib/utils/cn";
import { VOICE_ACTIONS } from "@/lib/voice/actions";
import type { VoiceActionDescriptor } from "@/lib/voice/types";

const ICONS: Record<string, LucideIcon> = {
  ListTodo,
  Target,
  BookOpen,
  MessageSquare,
  Search,
  CalendarPlus,
  TimerReset,
  FileText,
  FolderTree,
  Sparkles,
  LineChart,
  Lightbulb,
};

export interface VoiceActionListProps {
  /** Optional onTap handler — emits the action id. */
  onTap?: (action: VoiceActionDescriptor) => void;
  /** Filter the list to a specific subset. */
  filter?: (action: VoiceActionDescriptor) => boolean;
  /** Visual density — `compact` is used inside the overlay; `default` is the dedicated page. */
  variant?: "compact" | "default";
  className?: string;
}

/**
 * VoiceActionList — visual catalogue of every closed-set voice
 * action. The dedicated `/voice` page renders this; the overlay
 * uses the compact variant. Tap a card to fire the action (when
 * wired). Each card carries the confirmation tone from the
 * registry so the user knows whether the tap will commit
 * silently or pause for confirmation.
 */
export function VoiceActionList({
  onTap,
  filter,
  variant = "default",
  className,
}: VoiceActionListProps) {
  const items = VOICE_ACTIONS.filter(filter ?? (() => true));
  return (
    <ul
      data-testid="voice-action-list"
      className={cn(
        "grid gap-3",
        variant === "compact" ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3",
        className,
      )}
    >
      {items.map((action) => {
        const Icon = ICONS[action.icon] ?? Sparkles;
        return (
          <li key={action.id}>
            <button
              type="button"
              onClick={() => onTap?.(action)}
              data-action-id={action.id}
              data-confirmation={action.confirmation}
              className={cn(
                "group flex w-full flex-col items-start gap-2 rounded-2xl border border-border bg-card p-4 text-left shadow-sm transition-colors",
                "hover:border-primary/40 hover:bg-card/80",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              )}
            >
              <span
                aria-hidden="true"
                className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-primary/10 text-primary"
              >
                <Icon className="h-4 w-4" />
              </span>
              <span className="text-sm font-medium text-foreground">
                {action.label}
              </span>
              <span className="text-xs text-muted-foreground">
                {action.description}
              </span>
              <span
                className={cn(
                  "mt-1 inline-flex w-fit items-center rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide",
                  action.confirmation === "commit" &&
                    "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
                  action.confirmation === "confirm_once" &&
                    "bg-amber-500/10 text-amber-600 dark:text-amber-400",
                  action.confirmation === "confirm_explicit" &&
                    "bg-rose-500/10 text-rose-600 dark:text-rose-400",
                )}
              >
                {action.confirmation === "commit"
                  ? "Silent"
                  : action.confirmation === "confirm_once"
                    ? "Tap to confirm"
                    : "Explicit confirm"}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
