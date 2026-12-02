"use client";

import { FocusPreferencesForm } from "@/components/focus";
import { useFocusPreferences } from "@/hooks/use-focus-preferences";

/**
 * Focus settings route.
 *
 * Preferences are the user's own device-level choices persisted to
 * localStorage — the previous implementation rendered a sample
 * preference object and "persisted" it by firing an event nobody
 * listened to.
 */
export default function FocusSettingsPage() {
  const { preferences, savePreferences } = useFocusPreferences();

  return (
    <div className="mx-auto max-w-3xl">
      <FocusPreferencesForm
        initial={preferences}
        onSubmit={(next) => savePreferences(next)}
      />
    </div>
  );
}
