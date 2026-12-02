import Card from "./_card";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import type { AutomationPreferences } from "@/lib/automation/types";

import { cn } from "@/lib/utils/cn";

/**
 * Automation settings — three-block preferences form:
 *
 *   - Destructive actions need per-run approval (toggle)
 *   - Undo window in hours (1–48)
 *   - Quiet hours start + end (HH:MM)
 *
 * The form is intentionally minimal. Orovi's mental model is
 * "calm defaults; opt-in overrides" — every control is opt-out.
 */
export function AutomationSettings({
  preferences,
  className,
}: {
  preferences: AutomationPreferences;
  className?: string;
}) {
  return (
    <div className={cn("grid gap-6", className)}>
      <Card className="p-5">
        <Card.Header className="p-0 flex-row items-center justify-between">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            How Orovi treats destructive actions
          </p>
          <Badge variant={preferences.destructive_needs_elevation ? "success" : "warning"}>
            {preferences.destructive_needs_elevation ? "On by default" : "Off"}
          </Badge>
        </Card.Header>
        <Card.Content className="mt-4 grid gap-2 p-0 text-sm">
          <p className="text-foreground">
            Orovi asks for your approval on each run before destructive
            actions dispatch. Disabling this only applies to automations
            that explicitly opt out — not to user-initiated actions.
          </p>
        </Card.Content>
      </Card>

      <Card className="p-5">
        <Card.Header className="p-0 flex-row items-center justify-between">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            Undo window
          </p>
          <Badge variant="outline">{preferences.undo_window_hours}h</Badge>
        </Card.Header>
        <Card.Content className="mt-4 grid gap-3 p-0 text-sm">
          <label htmlFor="undo-hours" className="text-foreground">
            Hours after a run completes that an undo remains available.
          </label>
          <input
            id="undo-hours"
            type="number"
            min={1}
            max={48}
            defaultValue={preferences.undo_window_hours}
            className="h-10 w-24 rounded-md border border-input bg-background px-3 text-sm text-foreground"
          />
          <p className="text-xs text-muted-foreground">
            Clamped to 1–48 hours. Older runs are pruned and become
            un-undoable.
          </p>
        </Card.Content>
      </Card>

      <Card className="p-5">
        <Card.Header className="p-0 flex-row items-center justify-between">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            Quiet hours
          </p>
          <Badge variant="outline">
            {preferences.quiet_hours_start ?? "—"} to {preferences.quiet_hours_end ?? "—"}
          </Badge>
        </Card.Header>
        <Card.Content className="mt-4 grid gap-3 p-0 text-sm sm:grid-cols-2">
          <div className="grid gap-1.5">
            <label htmlFor="quiet-start" className="text-xs text-muted-foreground">
              Start
            </label>
            <input
              id="quiet-start"
              type="time"
              defaultValue={preferences.quiet_hours_start ?? "22:00"}
              className="h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground"
            />
          </div>
          <div className="grid gap-1.5">
            <label htmlFor="quiet-end" className="text-xs text-muted-foreground">
              End
            </label>
            <input
              id="quiet-end"
              type="time"
              defaultValue={preferences.quiet_hours_end ?? "07:00"}
              className="h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground"
            />
          </div>
        </Card.Content>
        <Card.Footer className="mt-4 flex flex-wrap items-center gap-3 p-0">
          <Button type="button" variant="default" size="sm" className="h-9 px-3">
            Save changes
          </Button>
        </Card.Footer>
      </Card>
    </div>
  );
}
