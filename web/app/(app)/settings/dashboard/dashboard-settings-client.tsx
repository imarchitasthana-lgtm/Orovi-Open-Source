"use client";

import { PlaceholderCard } from "../components/placeholder-card";
import { SelectPreference } from "../components/select-preference";
import { SettingsCard } from "../components/settings-card";
import { SettingsSection } from "../components/settings-section";
import { TogglePreference } from "../components/toggle-preference";
import { usePreferenceSave } from "../hooks/use-preference-save";

/**
 * Dashboard settings (client).
 *
 * Configures Mission Control defaults. Backend persistence is
 * stubbed; B-60 provides the dashboard-preferences endpoint.
 */
export function DashboardSettingsClient() {
  const defaultView = usePreferenceSave({
    initialValue: "overview",
    label: "Default view",
    delay: 600,
  });
  const showFocus = usePreferenceSave({
    initialValue: true,
    label: "Focus widget",
    delay: 500,
  });
  const showTasks = usePreferenceSave({
    initialValue: true,
    label: "Tasks widget",
    delay: 500,
  });
  const compactWidgets = usePreferenceSave({
    initialValue: false,
    label: "Compact widgets",
    delay: 500,
  });

  return (
    <div className="space-y-6">
      <SettingsSection
        title="Dashboard"
        description="Choose what you see first when you open Mission Control."
      />

      <PlaceholderCard
        title="Default view"
        description="The tab or layout shown when you open the dashboard."
        feedbackId="B-60"
      >
        <SelectPreference
          label="Default view"
          value={defaultView.value}
          onValueChange={defaultView.setValue}
          status={defaultView.status}
          disabled
          options={[
            { value: "overview", label: "Overview" },
            { value: "focus", label: "Focus" },
            { value: "tasks", label: "Tasks" },
            { value: "journal", label: "Journal" },
          ]}
        />
      </PlaceholderCard>

      <SettingsCard title="Widgets" description="Toggle the widgets you want on your dashboard.">
        <TogglePreference
          label="Focus widget"
          description="Show your current focus session and daily intention."
          checked={showFocus.value}
          onCheckedChange={showFocus.setValue}
          status={showFocus.status}
        />
        <TogglePreference
          label="Tasks widget"
          description="Show upcoming and overdue tasks at a glance."
          checked={showTasks.value}
          onCheckedChange={showTasks.setValue}
          status={showTasks.status}
        />
        <TogglePreference
          label="Compact widgets"
          description="Show more widgets in the same space."
          checked={compactWidgets.value}
          onCheckedChange={compactWidgets.setValue}
          status={compactWidgets.status}
        />
      </SettingsCard>
    </div>
  );
}
