"use client";

import Link from "next/link";
import { useState } from "react";

import Card from "./_card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import { DELETION_CONFIRMATION_PHRASE } from "@/lib/trust/constants";
import type { DeletionPlan } from "@/lib/trust/types";

import { cn } from "@/lib/utils/cn";

/**
 * Deletion card — plain-language consequence list + confirmation
 * phrase input. The confirm button is disabled until the user's
 * input EXACTLY matches the required phrase. Destructive plans
 * surface a "Begin cool-down" CTA that does NOT actually delete —
 * it arms a 24-hour cool-down the user can cancel.
 */
export function DeletionCard({
  plan,
  className,
}: {
  plan: DeletionPlan;
  className?: string;
}) {
  return (
    <Card className={cn("p-5", className)}>
      <Card.Header className="p-0 flex-row items-start justify-between gap-2">
        <div className="grid gap-1">
          <Badge variant="warning" className="px-3 py-1">
            {plan.kind === "full_account"
              ? "Danger zone"
              : "Destructive action"}
          </Badge>
          <Card.Title className="text-xl leading-snug tracking-tight">
            {plan.headline}
          </Card.Title>
        </div>
        <Badge variant="outline" className="px-3 py-1">
          Target: {plan.target_label}
        </Badge>
      </Card.Header>

      <Card.Content className="mt-4 grid gap-4 p-0 text-sm">
        <p className="text-sm text-foreground">{plan.body}</p>

        {plan.consequences.length > 0 ? (
          <section className="grid gap-2 rounded-lg border border-warning/40 bg-warning/5 p-3">
            <p className="text-[10px] uppercase tracking-wide text-warning">
              What will happen
            </p>
            <ul className="grid gap-1.5">
              {plan.consequences.map((c) => (
                <li
                  key={c.effect}
                  className="flex items-start gap-2 text-sm text-foreground"
                >
                  <Badge
                    variant={c.ring === "destructive" ? "destructive" : "warning"}
                    className="px-2 py-0.5 text-[10px]"
                  >
                    {c.ring.replace("_", " ")}
                  </Badge>
                  <span className="grid gap-0.5">
                    {c.effect}
                    {c.reversible ? (
                      <span className="text-[11px] text-success">
                        Reversible within {plan.undo_window_hours}h
                      </span>
                    ) : (
                      <span className="text-[11px] text-destructive">
                        Cannot be undone
                      </span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {plan.cooldown_hours > 0 ? (
          <p className="rounded-lg border border-border bg-card/40 p-3 text-xs text-muted-foreground">
            This action starts a{" "}
            <span className="font-medium text-foreground">
              {plan.cooldown_hours}-hour cool-down
            </span>
            . You can cancel it any time before it elapses.
          </p>
        ) : null}

        {plan.requires_double_confirmation ? (
          <ConfirmationForm />
        ) : (
          <SimpleConfirm />
        )}

        <div className="flex flex-wrap items-center gap-3">
          <Button asChild variant="ghost" size="sm">
            <Link href="/privacy">Back to Privacy Center</Link>
          </Button>
        </div>
      </Card.Content>
    </Card>
  );
}

function ConfirmationForm() {
  const [value, setValue] = useState("");
  const matches = value.trim() === DELETION_CONFIRMATION_PHRASE;
  return (
    <div className="grid gap-2 rounded-lg border border-border bg-background p-3">
      <label
        htmlFor="deletion-confirm"
        className="text-xs uppercase tracking-wide text-muted-foreground"
      >
        Type to confirm
      </label>
      <input
        id="deletion-confirm"
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={DELETION_CONFIRMATION_PHRASE}
        className="h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground"
        autoComplete="off"
        spellCheck={false}
      />
      <p className="text-[11px] text-muted-foreground">
        Required phrase: "{DELETION_CONFIRMATION_PHRASE}"
      </p>
      <Button
        type="button"
        variant="destructive"
        size="sm"
        className="px-4"
        disabled={!matches}
        aria-label="Arm destructive action"
      >
        {matches ? "Begin cool-down" : "Type the phrase first"}
      </Button>
    </div>
  );
}

function SimpleConfirm() {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="px-4 text-muted-foreground hover:text-foreground"
      >
        Cancel
      </Button>
      <Button
        type="button"
        variant="destructive"
        size="sm"
        className="px-4"
      >
        Continue
      </Button>
    </div>
  );
}
