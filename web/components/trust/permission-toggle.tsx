"use client";

import { Eye, GitBranch, Lightbulb, Square } from "lucide-react";

import { Badge } from "@/components/ui/badge";

import {
  AI_ACCESS_AUDIENCE_LABEL,
  AI_PERMISSION_ACTION_DESCRIPTION,
  AI_PERMISSION_ACTION_LABEL,
  DATA_CATEGORY_LABEL,
  DATA_CATEGORY_ONE_LINE,
} from "@/lib/trust/constants";
import type { AIPermissionToggle } from "@/lib/trust/types";

import { cn } from "@/lib/utils/cn";

/**
 * Single permission toggle — 4 switches (read / suggest /
 * remember / automate) + audience select. Plain-language captions
 * render below every action label so the user can answer "why?"
 * without leaving the row.
 */
export function PermissionToggle({
  toggle,
  onChange,
  className,
}: {
  toggle: AIPermissionToggle;
  onChange(next: AIPermissionToggle): void;
  className?: string;
}) {
  const update = (changes: Partial<AIPermissionToggle>) =>
    onChange({ ...toggle, ...changes });
  return (
    <div
      className={cn(
        "grid gap-3 rounded-xl border border-border bg-card/40 p-4",
        className,
      )}
      aria-label={`AI permissions for ${DATA_CATEGORY_LABEL[toggle.category]}`}
    >
      <div className="grid gap-1">
        <p className="text-sm font-medium leading-snug text-foreground">
          {DATA_CATEGORY_LABEL[toggle.category]}
        </p>
        <p className="text-xs text-muted-foreground">
          {DATA_CATEGORY_ONE_LINE[toggle.category]}
        </p>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <Switch
          label={AI_PERMISSION_ACTION_LABEL.read}
          description={AI_PERMISSION_ACTION_DESCRIPTION.read}
          icon={<Eye className="h-3.5 w-3.5" />}
          on={toggle.can_read}
          onChange={(can_read) => update({ can_read })}
        />
        <Switch
          label={AI_PERMISSION_ACTION_LABEL.suggest}
          description={AI_PERMISSION_ACTION_DESCRIPTION.suggest}
          icon={<Lightbulb className="h-3.5 w-3.5" />}
          on={toggle.can_suggest}
          onChange={(can_suggest) => update({ can_suggest })}
        />
        <Switch
          label={AI_PERMISSION_ACTION_LABEL.remember}
          description={AI_PERMISSION_ACTION_DESCRIPTION.remember}
          icon={<GitBranch className="h-3.5 w-3.5" />}
          on={toggle.can_remember}
          onChange={(can_remember) => update({ can_remember })}
          sensitive
        />
        <Switch
          label={AI_PERMISSION_ACTION_LABEL.automate}
          description={AI_PERMISSION_ACTION_DESCRIPTION.automate}
          icon={<Square className="h-3.5 w-3.5" />}
          on={toggle.can_automate}
          onChange={(can_automate) => update({ can_automate })}
          sensitive
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="outline" className="px-2 py-0.5">
          Who can access
        </Badge>
        <select
          aria-label="Audience"
          className="h-9 rounded-md border border-input bg-background px-3 text-xs text-foreground"
          value={toggle.audience}
          onChange={(e) =>
            update({
              audience: e.target
                .value as AIPermissionToggle["audience"],
            })
          }
        >
          <option value="private_only">
            {AI_ACCESS_AUDIENCE_LABEL.private_only}
          </option>
          <option value="internal_only">
            {AI_ACCESS_AUDIENCE_LABEL.internal_only}
          </option>
          <option value="team_shareable">
            {AI_ACCESS_AUDIENCE_LABEL.team_shareable}
          </option>
        </select>
      </div>
    </div>
  );
}

function Switch({
  label,
  description,
  icon,
  on,
  onChange,
  sensitive,
}: {
  label: string;
  description: string;
  icon: React.ReactNode;
  on: boolean;
  onChange(next: boolean): void;
  sensitive?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={cn(
        "flex items-start justify-between gap-2 rounded-lg border border-border bg-background p-2.5 text-left transition-colors",
        on ? "ring-1 ring-primary/60" : "hover:bg-card/70",
        sensitive && on ? "border-warning/40 bg-warning/5" : "",
      )}
    >
      <span className="grid gap-0.5">
        <span className="flex items-center gap-1.5 text-xs font-medium text-foreground">
          {icon}
          {label}
          {sensitive ? (
            <span className="rounded-full bg-warning/15 px-1.5 py-0.5 text-[9px] text-warning">
              irreversible
            </span>
          ) : null}
        </span>
        <span className="text-[11px] text-muted-foreground">
          {description}
        </span>
      </span>
      <span
        aria-hidden
        className={cn(
          "inline-flex h-5 w-9 items-center rounded-full transition-colors",
          on ? "bg-primary" : "bg-muted",
        )}
      >
        <span
          className={cn(
            "inline-block h-4 w-4 transform rounded-full bg-background transition-transform",
            on ? "translate-x-4" : "translate-x-0.5",
          )}
        />
      </span>
    </button>
  );
}
