import { Sparkles } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

import {
  COMMAND_ANSWER_CONFIDENCE_LABEL,
  type CommandAnswer,
} from "@/lib/search";

/**
 * AI answer card — the visual surface for a `CommandAnswer`.
 *
 * Renders headline + themes + bullets + confidence label. Sources
 * are summarised as a count rather than a list because the answer
 * card is meant to be the high-trust "Orovi says…" surface; the
 * detail list lives in the result list below it.
 *
 * Never colour-alone: the confidence label is always paired with
 * its descriptive sentence.
 */
export function CommandAnswerCard({
  answer,
  className,
  onOpenChatHref,
}: {
  answer: CommandAnswer;
  className?: string;
  onOpenChatHref?: string;
}) {
  return (
    <section
      className={cn(
        "rounded-xl border border-primary/30 bg-primary/5 p-5 shadow-sm",
        className,
      )}
      aria-label={answer.headline}
    >
      <header className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="mt-0.5 flex h-7 w-7 items-center justify-center rounded-md bg-primary/20 text-primary"
        >
          <Sparkles className="h-4 w-4" />
        </span>
        <div>
          <p className="text-xs uppercase tracking-wide text-primary">Orovi says</p>
          <h3 className="font-medium leading-tight text-foreground">{answer.headline}</h3>
        </div>
      </header>

      {answer.themes.length > 0 ? (
        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Themes">
          {answer.themes.map((theme) => (
            <li key={theme}>
              <Badge variant="outline">{theme}</Badge>
            </li>
          ))}
        </ul>
      ) : null}

      {answer.bullets.length > 0 ? (
        <ul className="mt-3 space-y-2">
          {answer.bullets.map((bullet, idx) => (
            <li
              key={`${answer.query}-${idx}`}
              className="flex gap-2 text-sm text-foreground/90"
            >
              <span aria-hidden="true" className="mt-2 h-1 w-1 shrink-0 rounded-full bg-primary/80" />
              <span>{bullet}</span>
            </li>
          ))}
        </ul>
      ) : null}

      <footer className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 rounded-md border border-primary/20 bg-primary/10 px-2 py-0.5 font-medium text-primary">
          <Sparkles className="h-3 w-3" aria-hidden="true" />
          {COMMAND_ANSWER_CONFIDENCE_LABEL[answer.confidence]}
        </span>
        <p className="text-muted-foreground">
          {answer.sources.length === 1
            ? "Drawing from 1 source."
            : `Drawing from ${answer.sources.length} sources.`}
        </p>
        {onOpenChatHref ? (
          <Button asChild variant="ghost" size="sm">
            <a href={onOpenChatHref}>Open in chat →</a>
          </Button>
        ) : null}
      </footer>
    </section>
  );
}
