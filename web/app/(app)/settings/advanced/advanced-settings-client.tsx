"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast-helpers";

import { SettingsCard } from "../components/settings-card";
import { SettingsSection } from "../components/settings-section";
import { TogglePreference } from "../components/toggle-preference";

/**
 * Advanced settings (client).
 *
 * Holds power-user and developer toggles that are local-only by
 * default. Clearing local preferences is destructive and requires
 * confirmation.
 */
export function AdvancedSettingsClient() {
  const [diagnostics, setDiagnostics] = useState(false);

  const handleReset = () => {
    if (typeof window === "undefined") return;
    if (!window.confirm("Reset all local preferences? This cannot be undone.")) return;
    Object.keys(window.localStorage)
      .filter((key) => key.startsWith("orovi.settings"))
      .forEach((key) => window.localStorage.removeItem(key));
    toast.success("Local preferences reset");
    window.location.reload();
  };

  return (
    <div className="space-y-6">
      <SettingsSection
        title="Advanced"
        description="Power-user options and local data controls."
      />

      <SettingsCard title="Diagnostics" description="Extra logging and developer aids.">
        <TogglePreference
          label="Diagnostic logging"
          description="Log additional events to the browser console for troubleshooting."
          checked={diagnostics}
          onCheckedChange={setDiagnostics}
        />
      </SettingsCard>

      <SettingsCard
        title="Reset"
        description="Remove all local-only settings and return to defaults."
      >
        <Button variant="destructive" onClick={handleReset}>
          Reset local preferences
        </Button>
      </SettingsCard>
    </div>
  );
}
