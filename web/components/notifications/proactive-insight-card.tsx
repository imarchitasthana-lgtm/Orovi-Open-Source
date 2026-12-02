"use client";

import { ChevronDown, ChevronUp, Sparkles } from "lucide-react";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

import type { Notification } from "@/lib/notifications";
import { EXPLANATION_CONFIDENCE_LABEL } from "@/lib/notifications";

/**
 * ProactiveInsightCard — special-cased card for `ai_insight`
 * notifications. Always surfaces the "Why am I seeing this?"
 * disclosure with the rationale + inputs used + confidence label.
 *
 * Mirrors the memory layer's `RecommendationExplainer` shape so
 * cross-pillar explainers behave identically.
 *
 * Client component because of the expand/collapse disclosure.
 */
export function ProactiveInsightCard({
  notification,
  defaultExpanded = false,
  className,
}: {
  notification: Notification;
  defaultExpanded?: boolean;
  className?: string;
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);

  return (
    <article
      className={cn(
        "group rounded-xl border border-accent/30 bg-accent/5 p-4 shadow-sm",
        notification.status === "unread" && "border-l-2 border-l-accent",
        className,
      )}
      aria-label={`Proactive insight: ${notification.title}`}
    >
      <header className="flex items-start gap-3">
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-accent/15 text-accent">
          <Sparkles className="h-5 w-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>Orovi noticed</span>
            <Badge variant="outline" className="bg-accent/15 text-accent border-accent/30 text-[10px]">
              {notification.explanation.confidence} confidence
            </Badge>
          </div>
          <h3 className="mt-1 font-medium leading-tight text-foreground">{notification.title}</h3>
          {notification.description ? (
            <p className="mt-1 text-sm leading-relaxed text-foreground/90">{notification.description}</p>
          ) : null}

          {expanded ? (
            <section className="mt-3 rounded-md border border-border bg-background/40 p-3 text-xs text-muted-foreground">
              <p className="font-medium text-foreground">{EXPLANATION_CONFIDENCE_LABEL[notification.explanation.confidence]}</p>
              <p className="mt-1">{notification.explanation.rationale}</p>
              {notification.explanation.inputs_used.length > 0 ? (
                <ul className="mt-2 space-y-0.5">
                  {notification.explanation.inputs_used.map((input) => (
                    <li key={input} className="font-mono text-[10px] text-muted-foreground/80">
                      · {input}
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
          ) : null}
        </div>
      </header>

      <footer className="mt-3 flex items-center justify-between gap-3">
        <span className="text-xs text-muted-foreground">
          {Math.round(notification.confidence * 100)}% confidence
        </span>
        <div className="flex items-center gap-1.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setExpanded((value) => !value)}
            aria-expanded={expanded}
            aria-controls={`explain-${notification.id}`}
          >
            {expanded ? (
              <>
                Hide <ChevronUp className="ml-1 h-3.5 w-3.5" aria-hidden />
              </>
            ) : (
              <>
                Why this appeared? <ChevronDown className="ml-1 h-3.5 w-3.5" aria-hidden />
              </>
            )}
          </Button>
          {notification.quick_actions.slice(0, 1).map((action) => (
            <Button asChild size="sm" key={action.id}>
              <a href={action.href} aria-label={action.label}>
                {action.label}
              </a>
            </Button>
          ))}
        </div>
      </footer>
    </article>
  );
}
