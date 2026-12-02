import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

import type { EveningReview } from "@/lib/notifications";

/**
 * EveningReviewCard — the optional nightly reflection card.
 *
 * Pure presentational. Renders the deterministic EveningReview
 * from `derive-evening-review.ts`. Never appears when the user
 * has declined `prefs.evening_review_enabled`.
 */
export function EveningReviewCard({
  review,
  onSkip,
  onAcknowledge,
  className,
}: {
  review: EveningReview;
  onSkip?: () => void;
  onAcknowledge?: () => void;
  className?: string;
}) {
  return (
    <section
      className={cn("rounded-2xl border border-border bg-card p-6 shadow-sm", className)}
      aria-label="Evening review"
    >
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Evening review</p>
          <h2 className="mt-1 text-xl font-medium leading-tight text-foreground">
            {review.headline}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {review.completed_tasks_count} moved today · {review.confidence} confidence
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          {onSkip ? (
            <Button variant="ghost" size="sm" onClick={onSkip}>
              Skip tonight
            </Button>
          ) : null}
          {onAcknowledge ? (
            <Button size="sm" onClick={onAcknowledge}>
              Acknowledge
            </Button>
          ) : null}
        </div>
      </header>

      {review.completed_highlights.length > 0 ? (
        <section className="mt-4 rounded-md border border-border bg-background/40 p-3">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Highlights</p>
          <ul className="mt-2 space-y-1.5 text-sm text-foreground/90">
            {review.completed_highlights.map((highlight) => (
              <li key={highlight}>· {highlight}</li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="mt-4 rounded-md border border-primary/20 bg-primary/5 p-3 text-sm text-foreground/90">
        <Badge variant="outline" className="text-[10px] bg-primary/15 text-primary border-primary/30">
          Goal nudge
        </Badge>
        <p className="mt-2">{review.goal_progress.nudge}</p>
      </section>

      {review.learning_thread ? (
        <section className="mt-4 rounded-md border border-accent/20 bg-accent/5 p-3 text-sm text-foreground/90">
          <Badge variant="outline" className="text-[10px] bg-accent/15 text-accent border-accent/30">
            Learning
          </Badge>
          <p className="mt-2">{review.learning_thread}</p>
        </section>
      ) : null}

      {review.tomorrow_priorities.length > 0 ? (
        <section className="mt-4">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Tomorrow</p>
          <ul className="mt-2 space-y-1.5 text-sm text-foreground/90">
            {review.tomorrow_priorities.map((priority) => (
              <li key={priority}>· {priority}</li>
            ))}
          </ul>
        </section>
      ) : null}

      <footer className="mt-4 rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
        {review.optional_acknowledgement}
      </footer>
    </section>
  );
}
