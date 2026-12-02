"use client";

import { useState } from "react";

import Card from "./_card";
import { PermissionToggle } from "./permission-toggle";
import { Badge } from "@/components/ui/badge";

import {
  AI_PROFILE_KIND_DESCRIPTION,
  AI_PROFILE_KIND_LABEL,
  AI_PROFILE_KINDS,
  DATA_CATEGORIES,
} from "@/lib/trust/constants";
import { defaultPermissionFor } from "@/lib/trust";
import type {
  AIComplianceReminder,
  AIPermissionToggle,
  AIProfileKind,
  DataCategory,
} from "@/lib/trust/types";

import { cn } from "@/lib/utils/cn";
import type { AIHomeView } from "@/lib/trust/types";

/**
 * AI Permissions card — surfaces every category × action toggle,
 * a default profile selector, and a small list of compliance
 * reminders ("Orovi asks because…"). Plain language throughout.
 */
export function AIPermissionCard({
  view,
  onChange,
  onProfileChange,
  className,
}: {
  view: AIHomeView;
  onChange(category: DataCategory, next: AIPermissionToggle): void;
  onProfileChange?(next: AIProfileKind): void;
  className?: string;
}) {
  return (
    <Card className={cn("p-5", className)}>
      <Card.Header className="p-0 flex-row items-center justify-between">
        <Badge variant="default" className="px-3 py-1">
          AI permissions
        </Badge>
        <span className="text-xs text-muted-foreground">
          {view.permissions.length} categories ·{" "}
          {view.reminders.length} reminder{view.reminders.length === 1 ? "" : "s"}
        </span>
      </Card.Header>
      <Card.Content className="mt-4 grid gap-3 p-0">
        <ProfileSelector
          active={view.default_profile}
          onChange={(next) => onProfileChange?.(next)}
        />
        <div className="grid gap-3 lg:grid-cols-2">
          {view.permissions.map((toggle) => (
            <PermissionToggle
              key={toggle.category}
              toggle={toggle}
              onChange={(next) => onChange(toggle.category, next)}
            />
          ))}
        </div>
        {view.reminders.length > 0 ? (
          <RemindersList reminders={view.reminders} />
        ) : null}
      </Card.Content>
    </Card>
  );
}

function ProfileSelector({
  active,
  onChange,
}: {
  active: AIProfileKind;
  onChange(next: AIProfileKind): void;
}) {
  const [showAll, setShow] = useState(false);
  const visible: AIProfileKind[] = showAll
    ? [...AI_PROFILE_KINDS]
    : (AI_PROFILE_KINDS as readonly AIProfileKind[]).slice(0, 3);
  return (
    <div className="grid gap-2 rounded-lg border border-border bg-card/30 p-3">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">
        Default profile
      </p>
      <div className="flex flex-wrap gap-2">
        {visible.map((kind) => {
          const isActive = kind === active;
          return (
            <button
              key={kind}
              type="button"
              aria-pressed={isActive}
              onClick={() => onChange(kind)}
              className={cn(
                "h-8 rounded-full border px-3 text-xs transition-colors",
                isActive
                  ? "border-primary/60 bg-primary/10 text-primary"
                  : "border-border bg-background text-foreground hover:bg-card/70",
              )}
            >
              {AI_PROFILE_KIND_LABEL[kind]}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="h-8 rounded-full border border-dashed border-border px-3 text-xs text-muted-foreground hover:text-foreground"
        >
          {showAll ? "Fewer" : "Show all"}
        </button>
      </div>
      <p className="text-[11px] text-muted-foreground">
        {AI_PROFILE_KIND_DESCRIPTION[active]}
      </p>
    </div>
  );
}

function RemindersList({
  reminders,
}: {
  reminders: AIComplianceReminder[];
}) {
  return (
    <ul className="grid gap-2">
      {reminders.map((r) => {
        const label = DATA_CATEGORIES.includes(r.category) ? r.category : null;
        return (
          <li
            key={r.id}
            className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning/5 p-3 text-sm"
          >
            <Badge variant="outline" className="px-2 py-0.5 text-warning">
              Heads-up
            </Badge>
            <span className="text-foreground">{r.reason}</span>
            {label ? (
              <span className="ml-auto text-[11px] text-muted-foreground">
                For {label}
              </span>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

export { defaultPermissionFor };
