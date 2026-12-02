import { Eye, Sparkles } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils/cn";

import {
  MEMORY_SOURCE_LABEL,
  RECOMMENDATION_EXPLANATION_CONFIDENCE_LABEL,
  type ExplanationBullet,
  type RecommendationExplanation,
} from "@/lib/memory";

/**
 * Recommendation explainer — the "Why am I seeing this?" panel.
 *
 * Every bullet carries its `source_memory_id` so the user can
 * drill back into the specific memory card and adjust it. The
 * dashboard renders this when a recommendation prompt is opened,
 * surfacing trust through transparency.
 */
export function RecommendationExplainer({
  explanation,
  className,
  onOpenControlsHref = "/memory/controls",
}: {
  explanation: RecommendationExplanation;
  className?: string;
  onOpenControlsHref?: string;
}) {
  const confidenceCls =
    explanation.confidence === "high"
      ? "bg-primary/15 text-primary border-primary/30"
      : explanation.confidence === "medium"
        ? "bg-warning/15 text-warning border-warning/30"
        : "bg-secondary text-secondary-foreground border-border";

  return (
    <aside
      className={cn(
        "rounded-xl border border-border bg-card p-5 shadow-sm",
        className,
      )}
      aria-label={explanation.headline}
    >
      <header className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="mt-0.5 flex h-7 w-7 items-center justify-center rounded-md bg-primary/10 text-primary"
        >
          <Eye className="h-4 w-4" />
        </span>
        <h3 className="font-medium leading-tight text-foreground">{explanation.headline}</h3>
      </header>

      <ul className="mt-3 space-y-2">
        {explanation.bullets.length === 0 ? (
          <li className="text-sm italic text-muted-foreground">Orovi has no specific reason to share yet.</li>
        ) : (
          explanation.bullets.map((bullet, index) => (
            <Bullet key={index} bullet={bullet} />
          ))
        )}
      </ul>

      <footer className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className={cn("inline-flex items-center rounded-md border px-2 py-0.5 font-medium", confidenceCls)}>
          <Sparkles className="mr-1 h-3 w-3" aria-hidden="true" />
          {RECOMMENDATION_EXPLANATION_CONFIDENCE_LABEL[explanation.confidence]}
        </span>
        <a
          href={onOpenControlsHref}
          className="text-muted-foreground underline-offset-2 hover:underline focus-visible:underline focus-visible:outline-none"
        >
          Open memory controls
        </a>
      </footer>
    </aside>
  );
}

function Bullet({ bullet }: { bullet: ExplanationBullet }) {
  if (!bullet.source_memory_id) {
    return (
      <li className="flex gap-2 text-sm text-foreground/90">
        <span aria-hidden="true" className="mt-2 h-1 w-1 shrink-0 rounded-full bg-muted-foreground/70" />
        <span>{bullet.text}</span>
      </li>
    );
  }
  return (
    <li className="flex gap-2 text-sm text-foreground/90">
      <span aria-hidden="true" className="mt-2 h-1 w-1 shrink-0 rounded-full bg-primary/80" />
      <div className="flex-1">
        <p>{bullet.text}</p>
        <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Badge variant="outline">{bullet.source_memory_id.slice(0, 8)}</Badge>
          {bullet.source_kind ? <span>· from {MEMORY_SOURCE_LABEL[bullet.source_kind]}</span> : null}
        </div>
      </div>
    </li>
  );
}
