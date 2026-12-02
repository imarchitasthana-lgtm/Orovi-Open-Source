"use client";

import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils/cn";
import {
  ANALYTICS_PRIVACY_STATEMENT,
  ANALYTICS_PREF_ADVICE,
  ANALYTICS_PREF_LABEL,
  DEFAULT_ANALYTICS_PREFS,
  type AnalyticsPreferences,
} from "@/lib/analytics";

/**
 * AnalyticsSettingsCard — interactive toggle grid.
 *
 * Renders one row per AnalyticsPreferences field with a Switch,
 * a label, and an explanation sentence from `ANALYTICS_PREF_ADVICE`.
 *
 * Receives initial state via `prefs` and lifts changes via
 * `onChange` (single helper signature so the parent route can
 * persist to Supabase / localStorage / URL).
 */
export interface AnalyticsSettingsCardProps {
  prefs: AnalyticsPreferences;
  onChange?: (next: AnalyticsPreferences) => void;
}

type PrefsField = keyof AnalyticsPreferences;

export function AnalyticsSettingsCard({
  prefs,
  onChange,
}: AnalyticsSettingsCardProps) {
  const [state, setState] = useState<AnalyticsPreferences>(prefs);

  const update = <K extends PrefsField>(field: K, value: AnalyticsPreferences[K]) => {
    const next = { ...state, [field]: value };
    setState(next);
    onChange?.(next);
  };

  return (
    <Card className="border-border/30 bg-card/40 shadow-elevation1">
      <CardHeader className="border-b border-border/30 pb-4">
        <CardTitle className="text-base font-medium text-foreground">
          Growth intelligence
        </CardTitle>
        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
          {ANALYTICS_PRIVACY_STATEMENT}
        </p>
      </CardHeader>
      <CardContent className="space-y-1.5 pt-5">
        {(Object.keys(state) as PrefsField[]).map((field) => (
          <ToggleRow
            key={field}
            label={ANALYTICS_PREF_LABEL[field]}
            advice={ANALYTICS_PREF_ADVICE[field]}
            enabled={Boolean(state[field])}
            onToggle={(value) => update(field, value as AnalyticsPreferences[PrefsField])}
          />
        ))}
        <div className="flex justify-end pt-4">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-xs"
            onClick={() => {
              const defaults = DEFAULT_ANALYTICS_PREFS;
              setState(defaults);
              onChange?.(defaults);
            }}
          >
            Reset to defaults
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function ToggleRow({
  label,
  advice,
  enabled,
  onToggle,
}: {
  label: string;
  advice: string;
  enabled: boolean;
  onToggle: (next: boolean) => void;
}) {
  return (
    <div
      className={cn(
        "flex items-start justify-between gap-4 rounded-lg border border-border/30 bg-background/40 p-3 transition motion-safe:hover:bg-card/40",
      )}
    >
      <div className="flex-1">
        <p className="text-sm font-medium text-foreground">{label}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{advice}</p>
      </div>
      <div className="flex items-center gap-2">
        <Badge
          variant={enabled ? "focus" : "secondary"}
          className="text-[10px] uppercase tracking-[0.18em]"
          aria-hidden="true"
        >
          {enabled ? "On" : "Off"}
        </Badge>
        <ToggleSwitch checked={enabled} onChange={onToggle} ariaLabel={label} />
      </div>
    </div>
  );
}

function ToggleSwitch({
  checked,
  onChange,
  ariaLabel,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  ariaLabel: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-6 w-11 shrink-0 rounded-full border transition motion-safe:hover:scale-[1.02]",
        checked
          ? "border-primary/40 bg-primary/30"
          : "border-border/40 bg-muted",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "absolute top-0.5 h-5 w-5 rounded-full bg-foreground/85 shadow transition-all motion-safe:duration-200",
          checked ? "left-[22px] bg-primary" : "left-0.5 bg-muted-foreground",
        )}
      />
    </button>
  );
}
