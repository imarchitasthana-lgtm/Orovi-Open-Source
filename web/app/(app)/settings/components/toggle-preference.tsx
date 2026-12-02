"use client";

import { Switch } from "@/components/ui/switch";

import type { SaveStatus } from "./save-status-indicator";
import { SettingsRow } from "./settings-row";

interface TogglePreferenceProps {
  label: string;
  description?: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  status?: SaveStatus;
}

/**
 * Toggle preference.
 *
 * A labeled on/off control that follows the project's switch primitive
 * and automatically binds the label to the control for screen readers.
 */
export function TogglePreference({
  label,
  description,
  checked,
  onCheckedChange,
  disabled,
  status,
}: TogglePreferenceProps) {
  const controlId = `toggle-${label}`.replace(/\s+/g, "-").toLowerCase();

  return (
    <SettingsRow
      label={label}
      description={description}
      htmlFor={controlId}
      saveStatus={status}
      control={
        <Switch
          id={controlId}
          checked={checked}
          onCheckedChange={onCheckedChange}
          disabled={disabled}
          aria-checked={checked}
        />
      }
    />
  );
}
