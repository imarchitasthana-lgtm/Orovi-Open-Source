"use client";

import { useState } from "react";

import { SCHEDULE_MONTHLY_MAX_DAY, SCHEDULE_MORNING_HOUR, SCHEDULE_EVENING_HOUR } from "@/lib/automation/constants";

import { TRIGGER_KIND_LABEL, TRIGGER_KINDS } from "@/lib/automation/types";
import type { TriggerConfig, TriggerKind } from "@/lib/automation/types";

import { cn } from "@/lib/utils/cn";

const WEEKDAYS = [
  { v: 0, label: "Sun" },
  { v: 1, label: "Mon" },
  { v: 2, label: "Tue" },
  { v: 3, label: "Wed" },
  { v: 4, label: "Thu" },
  { v: 5, label: "Fri" },
  { v: 6, label: "Sat" },
] as const;

/**
 * Trigger picker — closed-set picker with three visible groups:
 *
 *   - Schedule     (morning / evening / weekly / monthly)
 *   - Event-driven (calendar event_start / event_end / task.*)
 *   - State-driven (goal / journal / knowledge / AI pattern)
 *
 * Picking a trigger returns the configured `TriggerConfig`. The
 * builder screen owns the higher-level state.
 */
export function TriggerPicker({
  value,
  onChange,
  className,
}: {
  value: TriggerConfig;
  onChange(next: TriggerConfig): void;
  className?: string;
}) {
  const [hoverKind, setHoverKind] = useState<TriggerKind | null>(null);

  const updateKind = (kind: TriggerKind) => {
    onChange({
      kind,
      cadence: defaultCadenceFor(kind),
      label: TRIGGER_KIND_LABEL[kind],
    });
  };

  return (
    <div className={cn("grid gap-4", className)}>
      <PickerGroup
        title="Schedule"
        kinds={["schedule.morning", "schedule.evening", "schedule.weekly", "schedule.monthly"]}
        activeKind={value.kind}
        hoverKind={hoverKind}
        onHoverKind={setHoverKind}
        onPick={updateKind}
      />
      <PickerGroup
        title="Event-driven"
        kinds={[
          "calendar.event_start",
          "calendar.event_end",
          "task.completed",
          "task.created",
        ]}
        activeKind={value.kind}
        hoverKind={hoverKind}
        onHoverKind={setHoverKind}
        onPick={updateKind}
      />
      <PickerGroup
        title="State-driven"
        kinds={[
          "goal.milestone_reached",
          "journal.entry_created",
          "knowledge.note_created",
          "ai.pattern_detected",
        ]}
        activeKind={value.kind}
        hoverKind={hoverKind}
        onHoverKind={setHoverKind}
        onPick={updateKind}
      />

      {value.kind.startsWith("schedule.") ? (
        <CadenceControls value={value} onChange={onChange} />
      ) : null}
    </div>
  );
}

function PickerGroup({
  title,
  kinds,
  activeKind,
  hoverKind,
  onHoverKind,
  onPick,
}: {
  title: string;
  kinds: readonly TriggerKind[];
  activeKind: TriggerKind;
  hoverKind: TriggerKind | null;
  onHoverKind(next: TriggerKind | null): void;
  onPick(kind: TriggerKind): void;
}) {
  return (
    <fieldset className="grid gap-2">
      <legend className="text-xs uppercase tracking-wide text-muted-foreground">
        {title}
      </legend>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {kinds.map((k) => {
          const isActive = activeKind === k;
          const isHover = hoverKind === k;
          return (
            <button
              key={k}
              type="button"
              aria-pressed={isActive}
              onMouseEnter={() => onHoverKind(k)}
              onMouseLeave={() => onHoverKind(null)}
              onClick={() => onPick(k)}
              className={cn(
                "rounded-lg border px-3 py-2 text-left text-sm transition-colors",
                "border-border bg-card/40 text-foreground hover:bg-card/70",
                isActive
                  ? "border-primary/60 bg-primary/10 text-primary"
                  : "",
                isHover && !isActive ? "ring-1 ring-border/80" : "",
              )}
            >
              <span className="block leading-tight">
                {TRIGGER_KIND_LABEL[k]}
              </span>
              <span className="mt-1 block text-[10px] text-muted-foreground">
                {k}
              </span>
            </button>
          );
        })}
      </div>
      {/* Ensure all closed-set kinds are recognized for exhaustiveness. */}
      <span className="sr-only">{TRIGGER_KINDS.join(",")}</span>
    </fieldset>
  );
}

function CadenceControls({
  value,
  onChange,
}: {
  value: TriggerConfig;
  onChange(next: TriggerConfig): void;
}) {
  const hour = value.cadence?.hour ?? 9;
  const weekday = value.cadence?.weekday ?? 0;
  const dayOfMonth = value.cadence?.dayOfMonth ?? 1;
  const update = (changes: Partial<TriggerConfig["cadence"]>) => {
    onChange({
      ...value,
      cadence: { ...value.cadence, ...changes },
    });
  };
  return (
    <div className="grid gap-3 rounded-lg border border-border bg-card/40 p-4 text-sm">
      <div className="grid gap-1.5">
        <label className="text-xs uppercase tracking-wide text-muted-foreground" htmlFor="trigger-hour">
          Hour
        </label>
        <select
          id="trigger-hour"
          value={hour}
          onChange={(e) => update({ hour: Number(e.target.value) })}
          className="h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground"
        >
          {Array.from({ length: 24 }).map((_, h) => (
            <option key={h} value={h}>
              {String(h).padStart(2, "0")}:00
            </option>
          ))}
        </select>
        <p className="text-[11px] text-muted-foreground">
          Morning: {SCHEDULE_MORNING_HOUR}:00 · Evening: {SCHEDULE_EVENING_HOUR}:00
        </p>
      </div>

      {value.kind === "schedule.weekly" ? (
        <div className="grid gap-1.5">
          <label className="text-xs uppercase tracking-wide text-muted-foreground">
            Weekday
          </label>
          <div className="grid grid-cols-7 gap-1.5">
            {WEEKDAYS.map((d) => (
              <button
                key={d.v}
                type="button"
                aria-pressed={weekday === d.v}
                onClick={() => update({ weekday: d.v })}
                className={cn(
                  "h-10 rounded-md border text-xs transition-colors",
                  weekday === d.v
                    ? "border-primary/60 bg-primary/10 text-primary"
                    : "border-border bg-background text-foreground hover:bg-card/70",
                )}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {value.kind === "schedule.monthly" ? (
        <div className="grid gap-1.5">
          <label className="text-xs uppercase tracking-wide text-muted-foreground" htmlFor="trigger-dom">
            Day of month
          </label>
          <select
            id="trigger-dom"
            value={Math.min(SCHEDULE_MONTHLY_MAX_DAY, Math.max(1, dayOfMonth))}
            onChange={(e) => update({ dayOfMonth: Number(e.target.value) })}
            className="h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground"
          >
            {Array.from({ length: SCHEDULE_MONTHLY_MAX_DAY }).map((_, i) => i + 1).map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <p className="text-[11px] text-muted-foreground">
            Clamped to {SCHEDULE_MONTHLY_MAX_DAY} so we never miss Feb 30.
          </p>
        </div>
      ) : null}
    </div>
  );
}

function defaultCadenceFor(kind: TriggerKind): TriggerConfig["cadence"] {
  switch (kind) {
    case "schedule.morning": return { hour: SCHEDULE_MORNING_HOUR };
    case "schedule.evening": return { hour: SCHEDULE_EVENING_HOUR };
    case "schedule.weekly": return { weekday: 0, hour: 9 };
    case "schedule.monthly": return { dayOfMonth: 1, hour: 9 };
    default: return undefined;
  }
}
