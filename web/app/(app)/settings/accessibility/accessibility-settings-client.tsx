"use client";

import { useSettings } from "@/components/providers/settings-provider";

import { SelectPreference } from "../components/select-preference";
import { SettingsCard } from "../components/settings-card";
import { SettingsSection } from "../components/settings-section";
import { TogglePreference } from "../components/toggle-preference";

/**
 * Accessibility settings (client).
 *
 * Lets the user control motion, contrast, and scaling. These values
 * are owned by the frontend and are applied immediately.
 */
export function AccessibilitySettingsClient() {
  const {
    reducedMotion,
    setReducedMotion,
    highContrast,
    setHighContrast,
    fontScale,
    setFontScale,
  } = useSettings();

  return (
    <div className="space-y-6">
      <SettingsSection
        title="Accessibility"
        description="Make Orovi comfortable to use with motion, contrast, and scaling controls."
      />

      <SettingsCard title="Motion" description="Control how much animation Orovi uses.">
        <SelectPreference
          label="Reduce motion"
          description="Respect the OS setting, always reduce motion, or never reduce motion."
          value={reducedMotion}
          onValueChange={(value) => setReducedMotion(value as typeof reducedMotion)}
          tooltip="Reducing motion disables non-essential animations for users who prefer less movement."
          options={[
            { value: "system", label: "Match system" },
            { value: "on", label: "Reduce motion" },
            { value: "off", label: "Full motion" },
          ]}
        />
      </SettingsCard>

      <SettingsCard title="Contrast" description="Increase contrast across the interface.">
        <TogglePreference
          label="High contrast"
          description="Maximize contrast for text, borders, and interactive elements."
          checked={highContrast}
          onCheckedChange={setHighContrast}
        />
      </SettingsCard>

      <SettingsCard title="Text" description="Adjust how text is sized across the app.">
        <SelectPreference
          label="Font scale"
          description="Larger text can be easier to read on a tablet at arm's length."
          value={fontScale}
          onValueChange={(value) => setFontScale(value as typeof fontScale)}
          options={[
            { value: "sm", label: "Small" },
            { value: "base", label: "Default" },
            { value: "lg", label: "Large" },
          ]}
        />
      </SettingsCard>
    </div>
  );
}
