import { SettingsInteractive } from "./settings-interactive";

/**
 * `/analytics/settings` — analytics controls.
 */
export default function AnalyticsSettingsPage() {
  return (
    <div className="grid gap-6">
      <header>
        <h2 className="text-2xl font-semibold tracking-tight">Analytics settings</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          What the analytics layer tracks and surfaces.
        </p>
      </header>
      <SettingsInteractive />
    </div>
  );
}
