"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import type { SaveStatus } from "./save-status-indicator";
import { SettingsRow } from "./settings-row";

interface SelectOption {
  value: string;
  label: string;
}

interface SelectPreferenceProps {
  label: string;
  description?: string;
  value: string;
  options: SelectOption[];
  onValueChange: (value: string) => void;
  disabled?: boolean;
  status?: SaveStatus;
  /** Additional context shown as a native title tooltip on the row. */
  tooltip?: string;
}

/**
 * Select preference.
 *
 * A labeled single-select control that follows the project's select
 * primitive and binds the label to the trigger for assistive technology.
 */
export function SelectPreference({
  label,
  description,
  value,
  options,
  onValueChange,
  disabled,
  status,
  tooltip,
}: SelectPreferenceProps) {
  const controlId = `select-${label}`.replace(/\s+/g, "-").toLowerCase();

  return (
    <SettingsRow
      label={label}
      description={description}
      htmlFor={controlId}
      saveStatus={status}
      tooltip={tooltip}
      control={
        <Select value={value} onValueChange={onValueChange} disabled={disabled}>
          <SelectTrigger id={controlId} className="w-full min-w-[12rem]" aria-label={label}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      }
    />
  );
}
