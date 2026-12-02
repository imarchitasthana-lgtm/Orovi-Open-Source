import { Check, X } from "lucide-react";

import Card from "./_card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import {
  ACTION_KIND_LABEL,
  SUGGESTION_BASIS_LABEL,
  TRIGGER_KIND_LABEL,
} from "@/lib/automation/constants";
import type { AutomationSuggestion } from "@/lib/automation/types";

import { cn } from "@/lib/utils/cn";

/**
 * Suggestion card — one AI-proposed automation, with rationale and
 * approval / dismissal CTAs. The card is intentionally prominent
 * (calm-but-real) because suggestions are a primary CTA on the
 * automation home & empty states.
 *
 * The confidence meter is a thin pill shaped bar — not a graph —
 * because suggestions are about trust, not analytics.
 */
export function SuggestionCard({
  suggestion,
  onApprove,
  onDismiss,
  className,
}: {
  suggestion: AutomationSuggestion;
  onApprove?(): void;
  onDismiss?(): void;
  className?: string;
}) {
  const confidenceLevel =
    suggestion.confidence_pct >= 80
      ? "strong"
      : suggestion.confidence_pct >= 60
        ? "moderate"
        : "tentative";
  return (
    <Card className={cn("p-5", className)}>
      <Card.Header className="p-0 flex-row items-start justify-between gap-3">
        <div className="grid gap-2">
          <Badge variant="default" className="px-2.5 py-0.5">
            <span className="font-medium">
              {SUGGESTION_BASIS_LABEL[suggestion.basis.kind]}
            </span>
          </Badge>
          <Card.Title className="text-lg leading-tight tracking-tight">
            {suggestion.proposed_name}
          </Card.Title>
          {suggestion.proposed_description ? (
            <Card.Description className="text-sm text-muted-foreground">
              {suggestion.proposed_description}
            </Card.Description>
          ) : null}
        </div>
        <ConfidenceMeter pct={suggestion.confidence_pct} level={confidenceLevel} />
      </Card.Header>

      <Card.Content className="mt-4 grid gap-3 p-0 text-sm">
        <p className="text-sm text-foreground">{suggestion.rationale}</p>
        <div className="grid gap-2 rounded-lg border border-border bg-card/40 p-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">When</span>
            <span className="text-foreground">
              {TRIGGER_KIND_LABEL[suggestion.proposed_trigger_kind]}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Then</span>
            <span className="text-foreground">
              {suggestion.proposed_action_kinds
                .map((k) => ACTION_KIND_LABEL[k])
                .join(" · ")}
            </span>
          </div>
        </div>
      </Card.Content>

      <Card.Footer className="mt-4 flex flex-wrap items-center gap-2 p-0">
        {onApprove ? (
          <Button
            type="button"
            variant="default"
            size="sm"
            className="h-9 gap-1.5 px-3"
            onClick={onApprove}
            aria-label={`Approve ${suggestion.proposed_name}`}
          >
            <Check className="h-3.5 w-3.5" />
            Approve
          </Button>
        ) : null}
        {onDismiss ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-9 gap-1.5 px-3 text-muted-foreground"
            onClick={onDismiss}
            aria-label={`Dismiss ${suggestion.proposed_name}`}
          >
            <X className="h-3.5 w-3.5" />
            Not now
          </Button>
        ) : null}
      </Card.Footer>
    </Card>
  );
}

function ConfidenceMeter({
  pct,
  level,
}: {
  pct: number;
  level: "strong" | "moderate" | "tentative";
}) {
  const tone =
    level === "strong"
      ? "bg-primary/40"
      : level === "moderate"
        ? "bg-primary/25"
        : "bg-muted/50";
  return (
    <div className="grid gap-1 text-right">
      <span className="text-xs font-medium text-foreground">{pct}%</span>
      <span
        aria-hidden
        className={cn("h-1.5 w-24 rounded-full transition-colors", tone)}
      />
      <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
        {level}
      </span>
    </div>
  );
}
