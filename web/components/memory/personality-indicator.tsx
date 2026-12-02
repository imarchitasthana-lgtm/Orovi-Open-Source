import { cn } from "@/lib/utils/cn";

import { PERSONALITY_HELPER_TEXT } from "@/lib/memory";

/**
 * Personality indicator — a small status chip used by the
 * dashboard top row. Surfaces a label so the third column in
 * the personality + privacy + indicator grid doesn't go blank.
 */
export function PersonalityIndicator({
  label,
  value,
  className,
}: {
  label: string | null;
  value: string;
  className?: string;
}) {
  return (
    <article
      className={cn(
        "flex flex-col items-start justify-between rounded-xl border border-border bg-card p-5 shadow-sm",
        className,
      )}
      aria-label={value}
    >
      <p className="text-xs uppercase tracking-wide text-muted-foreground">
        {label ?? "Status"}
      </p>
      <p className="mt-3 text-base font-semibold text-foreground">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{PERSONALITY_HELPER_TEXT}</p>
    </article>
  );
}
