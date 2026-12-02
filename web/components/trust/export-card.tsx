"use client";

import Link from "next/link";
import { useState } from "react";

import Card from "./_card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import {
  EXPORT_FORMAT_LABEL,
  EXPORT_STRATEGY_LABEL,
} from "@/lib/trust/constants";
import type {
  ExportConcern,
  ExportHomeView,
  ExportStrategyKind,
} from "@/lib/trust/types";

import { cn } from "@/lib/utils/cn";

const STRATEGIES: ExportStrategyKind[] = ["all", "curated", "minimal"];

/**
 * Export card — strategy toggle + dynamic plan summary + common
 * concerns/reassurance list + Download CTA. The strategy toggle
 * never disables the Download action.
 */
export function ExportCard({
  view,
  onStrategyChange,
  className,
}: {
  view: ExportHomeView;
  onStrategyChange?(next: ExportStrategyKind): void;
  className?: string;
}) {
  return (
    <Card className={cn("p-5", className)}>
      <Card.Header className="p-0 flex-row items-center justify-between">
        <Badge variant="default" className="px-3 py-1">
          Export
        </Badge>
        <span className="text-xs text-muted-foreground">
          {view.plan.total_categories} categories included
        </span>
      </Card.Header>

      <Card.Content className="mt-4 grid gap-4 p-0 text-sm">
        <StrategyPicker
          active={view.plan.strategy}
          onChange={(s) => onStrategyChange?.(s)}
        />

        <section className="grid gap-2 rounded-lg border border-border bg-card/30 p-4">
          <div className="grid gap-1 sm:grid-cols-3">
            <PlanField
              label="Categories"
              value={`${view.plan.total_categories} of ${view.plan.choices.length}`}
            />
            <PlanField
              label="Size"
              value={view.plan.total_size_label}
            />
            <PlanField
              label="Estimated time"
              value={view.plan.estimated_at_label}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            {view.plan.contains_description}
          </p>
          <FormatList plan={view.plan} />
        </section>

        {view.concerns.length > 0 ? (
          <section className="grid gap-2 rounded-lg border border-border bg-card/20 p-4">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">
              Common hesitations
            </p>
            {view.concerns.map((c) => (
              <Concern key={c.id} concern={c} />
            ))}
          </section>
        ) : null}

        <div className="flex flex-wrap items-center gap-3">
          <Button asChild variant="default" size="lg" className="px-6">
            <Link
              href={`/api/trust/export?strategy=${view.plan.strategy}`}
              className="inline-flex items-center gap-2"
            >
              Download archive
            </Link>
          </Button>
          <Button asChild variant="ghost" size="sm">
            <a href="/docs/privacy/export">How exports work →</a>
          </Button>
        </div>
      </Card.Content>
    </Card>
  );
}

function StrategyPicker({
  active,
  onChange,
}: {
  active: ExportStrategyKind;
  onChange(next: ExportStrategyKind): void;
}) {
  return (
    <fieldset className="grid gap-2">
      <legend className="text-xs uppercase tracking-wide text-muted-foreground">
        Pick what to take with you
      </legend>
      <div className="grid gap-2 sm:grid-cols-3">
        {STRATEGIES.map((strategy) => {
          const isActive = strategy === active;
          return (
            <button
              key={strategy}
              type="button"
              aria-pressed={isActive}
              onClick={() => onChange(strategy)}
              className={cn(
                "grid gap-1 rounded-lg border px-3 py-2 text-left text-sm transition-colors",
                isActive
                  ? "border-primary/60 bg-primary/10 text-primary"
                  : "border-border bg-card/40 hover:bg-card/70",
              )}
            >
              <span className="font-medium">
                {EXPORT_STRATEGY_LABEL[strategy].split(" (")[0]}
              </span>
              <span className="text-[11px] text-muted-foreground">
                {EXPORT_STRATEGY_LABEL[strategy]}
              </span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

function PlanField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="mt-0.5 text-sm font-medium text-foreground">{value}</p>
    </div>
  );
}

function FormatList({ plan }: { plan: ExportHomeView["plan"] }) {
  const [showAll, setShow] = useState(false);
  return (
    <div className="grid gap-2">
      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
        Formats you'll receive
      </p>
      <div className="flex flex-wrap gap-1.5">
        {plan.choices
          .filter((c) => c.enabled)
          .slice(0, showAll ? plan.choices.length : 4)
          .map((c) => (
            <div
              key={c.category}
              className="rounded-full border border-border bg-background px-2 py-1 text-[10px] text-foreground"
            >
              {c.category} ·{" "}
              {c.formats.map((f) => EXPORT_FORMAT_LABEL[f]).join(", ")}
            </div>
          ))}
      </div>
      {plan.choices.filter((c) => c.enabled).length > 4 ? (
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="text-[11px] text-muted-foreground underline-offset-4 hover:underline"
        >
          {showAll ? "Collapse" : "Show all"}
        </button>
      ) : null}
    </div>
  );
}

function Concern({ concern }: { concern: ExportConcern }) {
  return (
    <div className="grid gap-0.5">
      <p className="text-sm text-foreground">{concern.concern}</p>
      <p className="text-[11px] text-muted-foreground">{concern.reassurance}</p>
    </div>
  );
}
