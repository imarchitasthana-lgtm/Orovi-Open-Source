"use client";

import { PlaceholderCard } from "../components/placeholder-card";
import { SelectPreference } from "../components/select-preference";
import { SettingsCard } from "../components/settings-card";
import { SettingsSection } from "../components/settings-section";
import { TogglePreference } from "../components/toggle-preference";
import { usePreferenceSave } from "../hooks/use-preference-save";

/**
 * Journal settings (client).
 *
 * Configures the writing experience. Backend persistence is
 * stubbed; B-61 provides the journal-preferences endpoint.
 */
export function JournalSettingsClient() {
  const autosave = usePreferenceSave({
    initialValue: "30",
    label: "Autosave interval",
    delay: 600,
  });
  const defaultTemplate = usePreferenceSave({
    initialValue: "blank",
    label: "Default template",
    delay: 600,
  });
  const showExtraction = usePreferenceSave({
    initialValue: true,
    label: "Show extraction status",
    delay: 500,
  });
  const focusMode = usePreferenceSave({
    initialValue: false,
    label: "Default to focus mode",
    delay: 500,
  });

  return (
    <div className="space-y-6">
      <SettingsSection
        title="Journal"
        description="Customize how your daily journal works."
      />

      <PlaceholderCard
        title="Autosave"
        description="How often Orovi saves while you write."
        feedbackId="B-61"
      >
        <SelectPreference
          label="Autosave interval"
          value={autosave.value}
          onValueChange={autosave.setValue}
          status={autosave.status}
          disabled
          options={[
            { value: "10", label: "Every 10 seconds" },
            { value: "30", label: "Every 30 seconds" },
            { value: "60", label: "Every minute" },
            { value: "manual", label: "Manual only" },
          ]}
        />
      </PlaceholderCard>

      <PlaceholderCard
        title="Default template"
        description="The starting text for each new entry."
        feedbackId="B-61"
      >
        <SelectPreference
          label="Template"
          value={defaultTemplate.value}
          onValueChange={defaultTemplate.setValue}
          status={defaultTemplate.status}
          disabled
          options={[
            { value: "blank", label: "Blank" },
            { value: "gratitude", label: "Gratitude" },
            { value: "morning", label: "Morning pages" },
            { value: "review", label: "Daily review" },
          ]}
        />
      </PlaceholderCard>

      <SettingsCard title="Editor" description="Toggles for the journal editor.">
        <TogglePreference
          label="Show extraction status"
          description="Display the AI extraction progress below the entry."
          checked={showExtraction.value}
          onCheckedChange={showExtraction.setValue}
          status={showExtraction.status}
        />
        <TogglePreference
          label="Default to focus mode"
          description="Open the journal in a distraction-free view."
          checked={focusMode.value}
          onCheckedChange={focusMode.setValue}
          status={focusMode.status}
        />
      </SettingsCard>
    </div>
  );
}
