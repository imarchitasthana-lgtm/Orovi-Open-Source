"use client";

import { useSettings } from "@/components/providers/settings-provider";

import { PlaceholderCard } from "../components/placeholder-card";
import { SelectPreference } from "../components/select-preference";
import { SettingsCard } from "../components/settings-card";
import { SettingsSection } from "../components/settings-section";
import { usePreferenceSave } from "../hooks/use-preference-save";

/**
 * Appearance settings (client).
 *
 * Controls visual preferences owned entirely by the frontend:
 * theme, UI density, and font scale. Values are persisted to
 * localStorage and mirrored to data-attributes on <html>.
 */
export function AppearanceSettingsClient() {
  const { theme, setTheme, density, setDensity, fontScale, setFontScale } = useSettings();

  const accent = usePreferenceSave({
    initialValue: "blue",
    label: "Accent color",
    delay: 600,
  });

  return (
    <div className="space-y-6">
      <SettingsSection
        title="Appearance"
        description="Choose how Orovi looks and how dense the interface feels."
      />

      <SettingsCard title="Theme" description="Choose the color scheme used across the app.">
        <SelectPreference
          label="Theme"
          description="Match your system or pick a theme outright. High contrast increases legibility."
          value={theme}
          onValueChange={(value) => setTheme(value as typeof theme)}
          status="idle"
          options={[
            { value: "system", label: "Match system" },
            { value: "dark", label: "Dark" },
            { value: "light", label: "Light" },
            { value: "hc", label: "High contrast" },
          ]}
        />
      </SettingsCard>

      <SettingsCard title="Density" description="Control how compact the interface feels.">
        <SelectPreference
          label="Density"
          description="Compact squeezes more on screen; Comfortable adds more breathing room."
          value={density}
          onValueChange={(value) => setDensity(value as typeof density)}
          status="idle"
          options={[
            { value: "compact", label: "Compact" },
            { value: "default", label: "Default" },
            { value: "comfortable", label: "Comfortable" },
          ]}
        />
      </SettingsCard>

      <SettingsCard title="Font scale" description="Adjust the size of text across the app.">
        <SelectPreference
          label="Font scale"
          description="Larger text can be easier to read on a tablet at arm's length."
          value={fontScale}
          onValueChange={(value) => setFontScale(value as typeof fontScale)}
          status="idle"
          options={[
            { value: "sm", label: "Small" },
            { value: "base", label: "Default" },
            { value: "lg", label: "Large" },
          ]}
        />
      </SettingsCard>

      <PlaceholderCard
        title="Accent color"
        description="The primary color used for buttons, focus rings, and highlights."
        feedbackId="B-67"
      >
        <SelectPreference
          label="Accent"
          value={accent.value}
          onValueChange={accent.setValue}
          status={accent.status}
          disabled
          options={[
            { value: "blue", label: "Blue" },
            { value: "violet", label: "Violet" },
            { value: "green", label: "Green" },
            { value: "amber", label: "Amber" },
          ]}
        />
      </PlaceholderCard>
    </div>
  );
}
