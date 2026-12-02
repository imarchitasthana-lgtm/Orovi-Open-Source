import Link from "next/link";
import { ArrowRight } from "lucide-react";

import Card from "./_card";
import { Button } from "@/components/ui/button";

import type { AutomationEmptyVariant } from "@/lib/automation/types";

import { automationEmptyStateFor } from "@/lib/automation";
import { cn } from "@/lib/utils/cn";

/**
 * Automation empty state — single calm hero card displaying the
 * variant's eyebrow/headline/body + primary CTA. Different from a
 * widget because it consumes the whole first viewport.
 */
export function AutomationEmptyState({
  variant,
  className,
}: {
  variant: AutomationEmptyVariant | "auto";
  className?: string;
}) {
  const resolved = variant === "auto" ? "blank" : variant;
  const empty = automationEmptyStateFor(resolved);
  return (
    <Card
      className={cn(
        "relative overflow-hidden p-8 md:p-12",
        "bg-gradient-to-br from-card via-card to-card/80 border-border/40 shadow-elevation3",
        className,
      )}
    >
      <p className="text-xs uppercase tracking-wide text-muted-foreground">
        {empty.eyebrow}
      </p>
      <h1 className="mt-3 max-w-2xl text-3xl font-semibold leading-tight tracking-tight md:text-4xl">
        {empty.headline}
      </h1>
      <p className="mt-3 max-w-2xl text-base text-muted-foreground">{empty.body}</p>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Button asChild variant="default" size="lg" className="px-6">
          <Link href={empty.cta_href} className="inline-flex items-center gap-2">
            {empty.cta_label}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>
    </Card>
  );
}
