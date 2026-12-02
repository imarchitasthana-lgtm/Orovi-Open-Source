import { Compass } from "lucide-react";

import { focusEmptyStateFor } from "@/lib/focus/derive-empty-state";
import type { FocusEmptyVariant } from "@/lib/focus/types";

import Card from "./_card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

/**
 * Empty state for the Focus home — surfaces the chosen variant.
 * Pure. `variant` is the four-value closed set so the picker + UI stay
 * in lockstep.
 */
export function FocusEmptyState({
  variant,
}: {
  variant: FocusEmptyVariant;
}) {
  const state = focusEmptyStateFor(variant);
  return (
    <Card className="p-10 md:p-12">
      <Card.Header className="p-0 items-center text-center">
        <Badge variant="outline" className="px-3 py-1 mx-auto">{state.eyebrow}</Badge>
        <span
          aria-hidden
          className="mt-8 flex h-12 w-12 items-center justify-center rounded-full bg-focus/10 text-focus"
        >
          <Compass className="h-6 w-6" />
        </span>
        <Card.Title className="mt-6 text-2xl font-semibold tracking-tight max-w-xl">
          {state.headline}
        </Card.Title>
        <Card.Description className="mt-3 max-w-xl text-base text-muted-foreground">
          {state.body}
        </Card.Description>
      </Card.Header>
      <Card.Footer className="mt-8 justify-center p-0">
        <Button asChild variant="default" size="lg" className="px-6">
          <a href={state.cta_href}>{state.cta_label}</a>
        </Button>
      </Card.Footer>
    </Card>
  );
}
